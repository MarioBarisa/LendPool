# LendPool

LendPool je studentski projekt decentralizirane aplikacije za kratkoročne P2P pozajmice u testnom ETH-u na mreži Sepolia. Zajmoprimac objavljuje zahtjev u javnom poolu, zaključava kolateral u visini 150 % iznosa pozajmice i određuje tri roka otplate s pripadajućim kamatama. Zajmodavac financira zahtjev, a kamata ovisi o tome koji je rok zajmoprimac ispoštovao. Ako zajam ostane neotplaćen nakon trećeg roka, zajmodavac može preuzeti kolateral.

## Podaci o projektu

| Kategorija| Value|
| --- | --- |
| **Student** | Mario Bariša |
| **Kolegij** | Blockchain aplikacije |
| **Nositelj kolegija** | izv. prof. dr. sc. Nikola Tanković |
| **Fakultet** | Fakultet informatike u Puli, Sveučilište Jurja Dobrile u Puli |
| **Akademska godina** | 2026./2027. |

[Izvedbeni plan nastave](https://sric.unipu.hr/_download/repository/2026-07-21-FIPUIPN2627.pdf#page=34) · [Profil nositelja kolegija](https://fipu.unipu.hr/fipu/nikola.tankovic)

## Tehnologije

Opseg projekta i tehnologije su definirani. Implementacija je u pripremi.

- **Pametni ugovor** — Solidity i OpenZeppelin Contracts
- **Razvoj i testiranje ugovora** — Hardhat, Mocha i Chai
- **Web-sučelje** — Vue 3, Vite i Bootstrap 5
- **Veza s ugovorom i novčanikom** — ethers.js v6 i MetaMask
- **Mrežna objava i verifikacija ugovora** — Sepolia i Etherscan
