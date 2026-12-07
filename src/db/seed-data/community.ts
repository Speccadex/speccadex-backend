/**
 * Közösségi mintaadat a seedhez: felhasználók, összerakott gépek (builds), posztok, kommentek.
 * Minden szereplő kitalált; az e-mail-címek az example.com tesztdomainen vannak.
 * Az alkatrészekre a katalógusbeli NÉV alapján hivatkozunk (lásd components.ts).
 */

/** Nem valódi jelszó-hash: a hitelesítés (Better-auth) bevezetésekor cserélendő. */
export const PLACEHOLDER_PASSWORD_HASH = 'seed-placeholder-not-a-real-hash';

export interface UserSeed {
    username: string;
    email: string;
    role: 'user' | 'admin';
}

export const users: UserSeed[] = [
    { username: 'kovacs_bence', email: 'kovacs.bence@example.com', role: 'user' },
    { username: 'nagy_anna', email: 'nagy.anna@example.com', role: 'user' },
    { username: 'szabo_mate', email: 'szabo.mate@example.com', role: 'user' },
    { username: 'toth_lili', email: 'toth.lili@example.com', role: 'user' },
    { username: 'admin', email: 'admin@example.com', role: 'admin' },
];

type Parts = [name: string, quantity: number][];

export interface BuildSeed {
    owner: string;
    title: string;
    description: string;
    isPublic: boolean;
    cpu?: string;
    mobo?: string;
    gpu?: string;
    cpuCooler?: string;
    case?: string;
    psu?: string;
    rams?: Parts;
    storages?: Parts;
    fans?: Parts;
}

export const builds: BuildSeed[] = [
    {
        owner: 'nagy_anna',
        title: 'Belépő szintű 1080p gamer gép',
        description: 'Olcsó, de minden mai játékot elvisz 1080p-n közepes-magas beállításokon. AM4, hogy később lehessen 5800X3D-re váltani.',
        isPublic: true,
        cpu: 'AMD Ryzen 5 5600',
        mobo: 'MSI B550M PRO-VDH WIFI',
        gpu: 'AMD Radeon RX 6600',
        cpuCooler: 'DeepCool AK400',
        case: 'Fractal Design Pop Mini Air',
        psu: 'Corsair CX650',
        rams: [['Kingston Fury Beast 16GB', 1]],
        storages: [['Kingston NV2 1TB NVMe', 1]],
        fans: [['Arctic P12 PWM PST', 2]],
    },
    {
        owner: 'kovacs_bence',
        title: '1440p AM5 gamer konfig',
        description: '7800X3D + RX 9070 XT: 1440p 144 Hz-hez. Halk léghűtés, jó airflow-s ház.',
        isPublic: true,
        cpu: 'AMD Ryzen 7 7800X3D',
        mobo: 'Gigabyte B650 AORUS ELITE AX',
        gpu: 'AMD Radeon RX 9070 XT',
        cpuCooler: 'Thermalright Peerless Assassin 120 SE',
        case: 'Lian Li Lancool 216',
        psu: 'Corsair RM850x',
        rams: [['Kingston Fury Beast 32GB DDR5 6000', 1]],
        storages: [['Samsung 990 Pro 2TB', 1]],
        fans: [['Arctic P14 PWM PST', 2]],
    },
    {
        owner: 'szabo_mate',
        title: 'Csendes Intel munkaállomás',
        description: 'Videóvágáshoz és fordításhoz: sok mag, 64 GB RAM, külön HDD az archívumnak.',
        isPublic: true,
        cpu: 'Intel Core i7-14700K',
        mobo: 'MSI MAG Z790 TOMAHAWK WIFI',
        gpu: 'NVIDIA GeForce RTX 4070 Super',
        cpuCooler: 'ARCTIC Liquid Freezer III 360',
        case: 'Corsair 4000D Airflow',
        psu: 'Seasonic Focus GX-850 ATX 3',
        rams: [['Corsair Vengeance 64GB DDR5 5600', 1]],
        storages: [
            ['WD Black SN850X 2TB', 1],
            ['Seagate IronWolf 4TB', 1],
        ],
        fans: [['Noctua NF-A12x25 PWM', 3]],
    },
    {
        owner: 'testuser',
        title: 'Kompakt ITX gép',
        description: 'Asztalra, kis helyre. Saját tervezet, még nem publikus.',
        isPublic: false,
        cpu: 'AMD Ryzen 7 9700X',
        mobo: 'ASUS ROG STRIX B650E-I GAMING WIFI',
        gpu: 'NVIDIA GeForce RTX 4060 Ti',
        cpuCooler: 'Noctua NH-L9a-AM5',
        case: 'Cooler Master MasterBox NR200P',
        psu: 'Corsair SF750',
        rams: [['G.Skill Flare X5 32GB DDR5 6000', 1]],
        storages: [['Crucial T500 2TB', 1]],
    },
    {
        owner: 'nagy_anna',
        title: 'Régi gép felújítása',
        description: 'A meglévő H510-es házba új alaplap + proci, a régi SATA SSD-k maradnak.',
        isPublic: true,
        cpu: 'Intel Core i5-12400F',
        mobo: 'ASUS Prime H610M-A D4',
        gpu: 'NVIDIA GeForce RTX 3060',
        cpuCooler: 'Be Quiet! Pure Rock 2',
        case: 'NZXT H510',
        psu: 'be quiet! System Power 10 500W',
        rams: [['Corsair Vengeance LPX 16GB DDR4 3200', 1]],
        storages: [
            ['Crucial MX500 1TB', 1],
            ['Kingston A400 480GB', 1],
        ],
    },
    {
        owner: 'kovacs_bence',
        title: 'Csúcs 4K gép',
        description: 'Ami belefér: RTX 5090, 9950X3D, 360-as AIO, 64 GB DDR5.',
        isPublic: true,
        cpu: 'AMD Ryzen 9 9950X3D',
        mobo: 'Gigabyte X870 AORUS ELITE WIFI7',
        gpu: 'NVIDIA GeForce RTX 5090',
        cpuCooler: 'Corsair NAUTILUS 360 RS',
        case: 'Lian Li O11 Dynamic EVO',
        psu: 'be quiet! Dark Power 13 1000W',
        rams: [['Kingston Fury Beast 64GB DDR5 6000', 1]],
        storages: [['Samsung 990 Pro 2TB', 2]],
        fans: [['Lian Li UNI FAN SL120 V2', 6]],
    },
    {
        owner: 'toth_lili',
        title: 'Irodai / tanulós gép integrált grafikával',
        description: 'Nincs külön videókártya, a 5600G iGPU-ja bőven elég böngészéshez és Office-hoz.',
        isPublic: true,
        cpu: 'AMD Ryzen 5 5600G',
        mobo: 'ASRock B450M Pro4',
        cpuCooler: 'Thermalright Assassin X 120 Refined SE',
        case: 'DeepCool CC560',
        psu: 'MSI MAG A650BN',
        rams: [['Kingston Fury Beast 16GB', 1]],
        storages: [['Crucial P3 Plus 1TB', 1]],
    },
    {
        owner: 'toth_lili',
        title: 'Intel 1440p középkategória',
        description: 'i5-14600K + RTX 5070, DDR5. Jó ár/érték 1440p-re.',
        isPublic: true,
        cpu: 'Intel Core i5-14600K',
        mobo: 'ASUS PRIME Z790-P',
        gpu: 'NVIDIA GeForce RTX 5070',
        cpuCooler: 'ARCTIC Freezer 36',
        case: 'NZXT H5 Flow',
        psu: 'be quiet! Pure Power 12 M 750W',
        rams: [['Corsair Vengeance 32GB DDR5 6000', 1]],
        storages: [['WD Black SN850X 1TB', 1]],
        fans: [['Arctic P12 PWM PST', 1]],
    },
];

export interface PostSeed {
    author: string;
    title: string;
    content: string;
    /** A szerző saját buildjének címe (opcionális). */
    build?: string;
}

export const posts: PostSeed[] = [
    {
        author: 'nagy_anna',
        title: 'Első saját építésű gépem – vélemények?',
        content: 'Most raktam össze az első gépemet, Ryzen 5 5600 + RX 6600. Minden megy 1080p-n, de a ház kicsit melegszik. Érdemes még ventit venni?',
        build: 'Belépő szintű 1080p gamer gép',
    },
    {
        author: 'kovacs_bence',
        title: '7800X3D vs 9800X3D – megérte maradni a régebbinél?',
        content: '1440p-n a különbség minimális volt a tesztekben, a megspórolt pénzt inkább a videókártyára tettem. Szerintetek?',
        build: '1440p AM5 gamer konfig',
    },
    {
        author: 'szabo_mate',
        title: 'Csendes munkaállomás – tapasztalatok fél év után',
        content: 'A 360-as AIO + Noctua ventik terhelés alatt is alig hallhatók. Egyetlen panasz: a 4000D-ben kevés a hely a kábeleknek.',
        build: 'Csendes Intel munkaállomás',
    },
    {
        author: 'testuser',
        title: 'Milyen tápot vegyek RTX 5070-hez?',
        content: 'A gyártó 650 W-ot ajánl, de 12V-2x6 csatlakozós tápot keresek. 750 W Gold elég lesz, vagy menjek 850-re?',
    },
    {
        author: 'kovacs_bence',
        title: '4K build kész!',
        content: 'Megérkezett az utolsó alkatrész is. Cyberpunk 4K path tracinggel DLSS-sel stabil 100+ FPS.',
        build: 'Csúcs 4K gép',
    },
    {
        author: 'toth_lili',
        title: 'Kell-e videókártya egy irodai gépbe?',
        content: 'A 5600G integrált grafikájával két monitort hajtok, semmi gond. Aki nem játszik, annak szerintem felesleges a dGPU.',
        build: 'Irodai / tanulós gép integrált grafikával',
    },
];

export interface CommentSeed {
    /** A poszt címe. */
    post: string;
    author: string;
    content: string;
}

export const comments: CommentSeed[] = [
    { post: 'Első saját építésű gépem – vélemények?', author: 'szabo_mate', content: 'Szép lett! Egy hátsó kifújó venti sokat segít a Pop Mini Airben.' },
    { post: 'Első saját építésű gépem – vélemények?', author: 'kovacs_bence', content: 'Az AK400 jó választás, ennél a procinál nem kell több.' },
    { post: 'Első saját építésű gépem – vélemények?', author: 'nagy_anna', content: 'Köszi, rendeltem még egy Arctic P12-t!' },
    { post: '7800X3D vs 9800X3D – megérte maradni a régebbinél?', author: 'toth_lili', content: 'GPU-limites felbontáson szerintem jól döntöttél.' },
    { post: 'Milyen tápot vegyek RTX 5070-hez?', author: 'kovacs_bence', content: 'Egy jó 750 W-os ATX 3.x Gold táp bőven elég, a Pure Power 12 M például natív 12V-2x6 kábellel jön.' },
    { post: 'Milyen tápot vegyek RTX 5070-hez?', author: 'szabo_mate', content: 'Ha később erősebb kártyát tervezel, akkor 850 W, különben felesleges.' },
    { post: '4K build kész!', author: 'nagy_anna', content: 'Ez brutális! Mennyit eszik a gép terhelés alatt?' },
    { post: '4K build kész!', author: 'kovacs_bence', content: 'Játék közben kb. 750-800 W a falból mérve.' },
    { post: 'Kell-e videókártya egy irodai gépbe?', author: 'testuser', content: 'Egyetértek, és sokkal halkabb is így a gép.' },
];
