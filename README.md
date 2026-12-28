# LendPool

LendPool je studentski projekt decentralizirane aplikacije za kratkoročne P2P pozajmice u testnom ETH-u na mreži Sepolia. Zajmoprimac objavljuje zahtjev u javnom poolu, zaključava kolateral u visini 150 % iznosa pozajmice i određuje tri roka otplate s pripadajućim kamatama. Zajmodavac financira zahtjev, a kamata ovisi o tome koji je rok zajmoprimac ispoštovao. Ako zajam ostane neotplaćen nakon trećeg roka, zajmodavac može preuzeti kolateral.

[Read in English](#english)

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

## English

[Čitaj na hrvatskom](#lendpool)

LendPool is a student project for a decentralized application that enables short-term peer-to-peer loans in test ETH on Sepolia. The borrower posts a request in a public pool, locks up collateral equal to 150% of the loan amount, and sets three repayment deadlines, each with its own interest rate. A lender funds the request, and the interest rate depends on which deadline the borrower meets. If the loan remains unpaid after the third deadline, the lender can claim the collateral.

### Project details

| Category | Value |
| --- | --- |
| **Student** | Mario Bariša |
| **Course** | Blockchain Applications |
| **Course instructor** | Associate Professor Nikola Tanković, PhD |
| **Faculty** | Faculty of Informatics in Pula, Juraj Dobrila University of Pula |
| **Academic year** | 2026/2027 |

[Course syllabus](https://sric.unipu.hr/_download/repository/2026-07-21-FIPUIPN2627.pdf#page=34) · [Instructor profile](https://fipu.unipu.hr/fipu/nikola.tankovic)

### Technologies

The project scope and technology stack have been defined. Implementation is in preparation.

- **Smart contract** — Solidity and OpenZeppelin Contracts
- **Contract development and testing** — Hardhat, Mocha, and Chai
- **Web interface** — Vue 3, Vite, and Bootstrap 5
- **Contract and wallet integration** — ethers.js v6 and MetaMask
- **Deployment and contract verification** — Sepolia and Etherscan
