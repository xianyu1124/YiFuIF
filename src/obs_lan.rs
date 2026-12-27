//! Only explicitly selected, directly connected private IPv4 networks.
use std::{
    io,
    net::{IpAddr, Ipv4Addr},
    path::Path,
};
use windows_sys::Win32::{
    Foundation::ERROR_INSUFFICIENT_BUFFER,
    NetworkManagement::IpHelper::{
        GetIpAddrTable, MIB_IPADDRROW_XP, MIB_IPADDRTABLE, MIB_IPADDR_DELETED,
        MIB_IPADDR_DISCONNECTED, MIB_IPADDR_TRANSIENT,
    },
    Security::Cryptography::{BCryptGenRandom, BCRYPT_USE_SYSTEM_PREFERRED_RNG},
};

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub(super) struct Network {
    pub ip: Ipv4Addr,
    mask: u32,
}

impl Network {
    pub(super) fn allows(self, peer: IpAddr) -> bool {
        let IpAddr::V4(peer) = peer else { return false };
        peer.is_private() && (u32::from(peer) ^ u32::from(self.ip)) & self.mask == 0
    }
}

pub(super) fn networks() -> Vec<Network> {
    // Windows IP Helper returns a variable-length, DWORD-aligned table.
    // Never perform a network probe, DNS query or best-route guess.
    let mut buf = vec![0u32; 256];
    for _ in 0..3 {
        let mut bytes = (buf.len() * 4) as u32;
        let table = buf.as_mut_ptr().cast::<MIB_IPADDRTABLE>();
        let result = unsafe { GetIpAddrTable(table, &mut bytes, 0) };
        if result == ERROR_INSUFFICIENT_BUFFER && bytes <= 1024 * 1024 {
            buf.resize((bytes as usize).div_ceil(4), 0);
            continue;
        }
        if result != 0 {
            break;
        }
        let count = buf[0] as usize;
        let offset = std::mem::offset_of!(MIB_IPADDRTABLE, table);
        if count > (buf.len() * 4 - offset) / size_of::<MIB_IPADDRROW_XP>() {
            break;
        }
        let rows = unsafe {
            std::slice::from_raw_parts(
                buf.as_ptr().byte_add(offset).cast::<MIB_IPADDRROW_XP>(),
                count,
            )
        };
        let mut result = Vec::new();
        for row in rows {
            let ip = Ipv4Addr::from(row.dwAddr.to_ne_bytes());
            let mask = u32::from_be(row.dwMask);
            let excluded = MIB_IPADDR_DELETED | MIB_IPADDR_DISCONNECTED | MIB_IPADDR_TRANSIENT;
            if row.wType as u32 & excluded != 0
                || !ip.is_private()
                || !(8..=31).contains(&mask.leading_ones())
                || mask.leading_ones() != mask.count_ones()
            {
                continue;
            }
            if !result.iter().any(|n: &Network| n.ip == ip) {
                result.push(Network { ip, mask });
            }
        }
        return result;
    }
    Vec::new()
}

// A stable, revocable browser-source URL. Only the key persists, never an
// instruction to open a network listener after a restart or network change.
pub(super) fn link_key(path: &Path, reset: bool) -> io::Result<String> {
    use std::fs;
    if !reset && path.try_exists()? {
        if fs::symlink_metadata(path)?.len() > 4096 {
            return Err(io::ErrorKind::InvalidData.into());
        }
        let key = crate::worker::protect(&fs::read(path)?, false)?;
        return format_key(&key);
    }
    let mut key = [0u8; 24];
    if unsafe {
        BCryptGenRandom(
            std::ptr::null_mut(),
            key.as_mut_ptr(),
            key.len() as u32,
            BCRYPT_USE_SYSTEM_PREFERRED_RNG,
        )
    } != 0
    {
        return Err(io::ErrorKind::Other.into());
    }
    let encrypted = crate::worker::protect(&key, true)?;
    crate::installer::atomic_new(path, &encrypted).map_err(|_| io::ErrorKind::Other)?;
    format_key(&key)
}
fn format_key(key: &[u8]) -> io::Result<String> {
    if key.len() != 24 {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(key.iter().map(|x| format!("{x:02x}")).collect())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn peers_must_share_a_private_subnet() {
        let net = Network {
            ip: Ipv4Addr::new(192, 168, 42, 1),
            mask: 0xffffff00,
        };
        for peer in ["192.168.43.2", "127.0.0.1", "::1", "8.8.8.8", "10.0.0.4"] {
            assert!(!net.allows(peer.parse().unwrap()));
        }
        assert!(net.allows("192.168.42.6".parse().unwrap()));
        assert!(networks().iter().all(|n| n.ip.is_private()));
    }
    #[test]
    fn link_stays_local_and_can_be_revoked() {
        let dir = std::env::temp_dir().join(format!("yifu-obs-key-{}", std::process::id()));
        std::fs::create_dir(&dir).unwrap();
        let path = dir.join("link.dat");
        let key = link_key(&path, false).unwrap();
        assert_eq!(key.len(), 48);
        assert_eq!(link_key(&path, false).unwrap(), key);
        assert_ne!(std::fs::read(&path).unwrap(), key.as_bytes());
        assert_ne!(link_key(&path, true).unwrap(), key);
        std::fs::remove_file(path).unwrap();
        std::fs::remove_dir(dir).unwrap();
    }
}
