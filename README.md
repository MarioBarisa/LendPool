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

Opseg projekta i tehnologije su definirani. Trenutačno je dostupan lokalni prototip za provjeru MetaMaska i Sepolije.

- **Pametni ugovor** — Solidity i OpenZeppelin Contracts
- **Razvoj i testiranje ugovora** — Hardhat, Mocha i Chai
- **Web-sučelje** — Vue 3, Vite i Bootstrap 5
- **Veza s ugovorom i novčanikom** — ethers.js v6 i MetaMask
- **Mrežna objava i verifikacija ugovora** — Sepolia i Etherscan

## Lokalni prototip

Potreban je Node.js 24.14.1 ili noviji iz serije 24 te preglednik s MetaMaskom.

```sh
cd prototype
npm ci
npm run dev
```

Otvori [127.0.0.1:5173](http://127.0.0.1:5173), klikni **Spoji MetaMask** i potvrdi račun u proširenju. Ako je odabrana druga mreža, klikni **Prebaci na Sepoliju** i potvrdi promjenu. Na Sepoliji možeš osvježiti saldo, poslati testni ETH uz potvrdu u MetaMasku ili podijeliti adresu i QR za primitak. Povijest učitava dolazne i odlazne transakcije računa, a slanja pokrenuta iz ovog preglednika označava kao **LendPool**. U zaglavlju možeš odabrati temu i boju naglaska. [Rezultati provjera](docs/DNEVNIK.md)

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

The project scope and technology stack have been defined. A local prototype is available for testing MetaMask and Sepolia.

- **Smart contract** — Solidity and OpenZeppelin Contracts
- **Contract development and testing** — Hardhat, Mocha, and Chai
- **Web interface** — Vue 3, Vite, and Bootstrap 5
- **Contract and wallet integration** — ethers.js v6 and MetaMask
- **Deployment and contract verification** — Sepolia and Etherscan

### Local prototype

Use Node.js 24.14.1 or later in the 24.x series and a browser with MetaMask.

```sh
cd prototype
npm ci
npm run dev
```

Open [127.0.0.1:5173](http://127.0.0.1:5173), click **Spoji MetaMask** (Connect MetaMask), and approve the account in the extension. If another network is selected, click **Prebaci na Sepoliju** (Switch to Sepolia) and approve the change. On Sepolia, you can refresh the balance, send test ETH with MetaMask approval, or share your address or QR code to receive it. The history lists incoming and outgoing transactions, with a **LendPool** label for sends started in this browser. Choose the theme and accent color in the header. [Verification results](docs/DNEVNIK.md)
