/**
 * Landingspagina's per taal/land. Feiten gelijk aan de Engelse site:
 * rent tot 0.00204 SOL per oud account, ~0.0013 SOL surplus per gehouden account van vóór
 * september 2026, 10% fee op rent, 2.55% op dust-verkoop, checken zonder verbinden.
 */
import type { PreviewUi } from '@/lib/previewUi';

export type LocaleCopy = {
  slug: string;       // route, bv. 'ko'
  lang: string;       // BCP-47 voor hreflang / <html lang>
  title: string;
  description: string;
  h1: string;
  sub: string;
  points: { h: string; p: string }[];
  safety: string;
  checkerHint: string;
  faq: { q: string; a: string }[];
  /** Teksten van de checker; ontbrekende velden vallen terug op Engels (PREVIEW_UI_EN). */
  ui?: Partial<PreviewUi>;
};

export const LOCALES: LocaleCopy[] = [
  {
    slug: 'ko',
    lang: 'ko',
    title: '솔라나 지갑에 묶인 SOL 되찾기: 빈 토큰 계정 닫고 더스트 팔기 · SolanaSweeper',
    description: '빈 토큰 계정과 죽은 밈코인이 SOL을 잠가 두고 있습니다. 지갑 연결 없이 확인하고, SOL-E가 되찾아 드립니다.',
    h1: '죽은 밈코인이 아직 당신의 SOL을 잡고 있습니다',
    sub: '토큰을 받을 때마다 솔라나는 계정을 만들고 보증금(rent)을 잠급니다. 코인을 팔아도 그 SOL은 돌아오지 않습니다. SOL-E가 찾아서 돌려드립니다.',
    points: [
      { h: '빈 계정 닫기', p: '오래된 계정 하나당 최대 0.00204 SOL. 밈코인을 많이 거래했다면 금방 쌓입니다.' },
      { h: '보유 중인 토큰의 잉여 rent', p: '2026년 9월 이전에 만든 계정은 지금 필요한 것보다 약 0.0013 SOL을 더 갖고 있습니다. 계정과 토큰은 그대로 두고 차액만 회수합니다.' },
      { h: '더스트를 SOL로', p: '소각하지 않고 Jupiter로 SOL로 바꿉니다. 수수료는 판매 금액의 2.55%뿐입니다.' },
    ],
    safety: '논커스터디얼: 키는 당신의 지갑을 떠나지 않으며, 모든 거래는 직접 서명합니다. 수수료는 회수한 rent의 10%, 더스트 판매의 2.55%.',
    checkerHint: '지갑 주소를 붙여넣으면 연결 없이 바로 확인됩니다.',
    faq: [
      { q: '정말 안전한가요?', a: '네. 잔액이 남은 계정은 솔라나가 닫지 못하게 막습니다. 시드 문구를 묻지 않으며, 모든 거래는 당신의 지갑에서 직접 승인합니다.' },
      { q: '얼마나 돌려받을 수 있나요?', a: '지갑마다 다릅니다. 오래된 빈 계정 100개면 약 0.2 SOL입니다. 위의 확인 도구로 내 금액을 먼저 보세요.' },
      { q: '어떤 지갑을 지원하나요?', a: 'Phantom, Solflare 및 대부분의 솔라나 지갑을 지원합니다.' },
    ],
    ui: {
      title: '아무 지갑이나 확인', subtitle: '연결 필요 없음',
      intro: '토큰 계정에 잠긴 SOL과 더스트의 가치를 확인하세요.',
      placeholder: '지갑 주소 붙여넣기', check: '확인', scanning: '온체인 스캔 중…',
      errEmpty: '먼저 솔라나 지갑 주소를 붙여넣으세요.', errInvalid: '올바른 솔라나 주소가 아닌 것 같습니다.',
      errBusy: '지금 요청이 많습니다. 몇 초 후 다시 시도하세요.', errNetwork: '이 주소를 스캔하지 못했습니다(네트워크). 다시 시도하세요.',
      clean: '이 지갑은 이미 깨끗합니다: 빈 계정, 잉여 rent, 팔 더스트가 없습니다.',
      youGetBack: '돌려받을 수 있는 금액', afterRentFee: '수수료 10% 차감 후', afterSwapFee: '수수료 {p}% 차감 후',
      emptyOne: '닫을 빈 토큰 계정 {n}개', emptyMany: '닫을 빈 토큰 계정 {n}개',
      excessOne: '유지하는 계정 {n}개의 잉여 rent', excessMany: '유지하는 계정 {n}개의 잉여 rent',
      dustOne: '팔 수 있는 더스트 토큰 {n}개 ({usd})', dustMany: '팔 수 있는 더스트 토큰 {n}개 ({usd})',
      dustLabel: '더스트', dustChecking: '가치 확인 중…', dustUnpriced: '가격 확인 불가, Pro Mode에서 확인하세요',
      ctaAll: '지갑 연결하고 모두 정리하기', ctaReclaim: '지갑 연결하고 되찾기',
      trust: '시드 문구 불필요 · 모든 항목을 직접 승인 · 자체 컨트랙트 없음', trustLink: '안전한 이유',
      card: '🪦 공유용 지갑 카드 열기', estimate: '예상치입니다. 모든 항목을 확인하고 모든 거래를 내 지갑에서 직접 서명합니다.',
    },
  },
  {
    slug: 'id',
    lang: 'id',
    title: 'Ambil kembali SOL terkunci di wallet Solana · SolanaSweeper',
    description: 'Akun token kosong dan memecoin mati masih mengunci SOL kamu. Cek tanpa connect wallet, lalu SOL-E ambilkan kembali.',
    h1: 'Memecoin yang sudah mati masih menahan SOL kamu',
    sub: 'Setiap kali kamu menerima token, Solana membuat akun dan mengunci deposit (rent). Menjual koinnya tidak mengembalikan SOL itu. SOL-E menemukannya dan mengembalikannya ke wallet kamu.',
    points: [
      { h: 'Tutup akun kosong', p: 'Sampai 0.00204 SOL per akun lama. Kalau kamu sering trading memecoin, jumlahnya cepat bertambah.' },
      { h: 'Surplus rent dari token yang masih kamu simpan', p: 'Akun yang dibuat sebelum September 2026 menyimpan sekitar 0.0013 SOL lebih dari yang sekarang dibutuhkan. Kami tarik selisihnya, akun dan token tetap aman.' },
      { h: 'Dust jadi SOL', p: 'Bukan dibakar, tapi dijual ke SOL lewat Jupiter. Biayanya cuma 2.55% dari hasil penjualan.' },
    ],
    safety: 'Non-custodial: kunci tidak pernah keluar dari wallet kamu dan kamu menandatangani setiap transaksi sendiri. Biaya 10% dari rent yang kembali, 2.55% dari penjualan dust.',
    checkerHint: 'Tempel alamat wallet untuk cek tanpa connect.',
    faq: [
      { q: 'Apakah aman?', a: 'Ya. Solana menolak menutup akun yang masih ada saldonya. Kami tidak pernah meminta seed phrase, dan setiap transaksi kamu setujui sendiri di wallet.' },
      { q: 'Berapa yang bisa kembali?', a: 'Tergantung wallet. 100 akun kosong yang lama sekitar 0.2 SOL. Cek dulu angkamu dengan alat di atas.' },
      { q: 'Wallet apa saja yang didukung?', a: 'Phantom, Solflare, dan sebagian besar wallet Solana lainnya.' },
    ],
    ui: {
      title: 'Cek wallet apa pun', subtitle: 'tanpa connect',
      intro: 'Lihat SOL yang terkunci di akun token kamu dan berapa nilai dust kamu.',
      placeholder: 'tempel alamat wallet', check: 'Cek', scanning: 'Memindai on-chain…',
      errEmpty: 'Tempel alamat wallet Solana dulu.', errInvalid: 'Sepertinya itu bukan alamat Solana yang valid.',
      errBusy: 'Sedang ramai. Coba lagi beberapa detik lagi.', errNetwork: 'Alamat ini gagal dipindai (jaringan). Coba lagi.',
      clean: 'Wallet ini sudah bersih: tidak ada akun kosong, surplus rent, atau dust untuk dijual.',
      youGetBack: 'bisa kamu dapatkan kembali', afterRentFee: 'setelah biaya 10%', afterSwapFee: 'setelah biaya {p}%',
      emptyOne: '{n} akun token kosong untuk ditutup', emptyMany: '{n} akun token kosong untuk ditutup',
      excessOne: 'kelebihan rent dari {n} akun yang tetap Anda simpan', excessMany: 'kelebihan rent dari {n} akun yang tetap Anda simpan',
      dustOne: '{n} token dust ({usd}) untuk dijual', dustMany: '{n} token dust ({usd}) untuk dijual',
      dustLabel: 'Dust', dustChecking: 'mengecek nilai…', dustUnpriced: 'harga tidak tersedia, cek di Pro Mode',
      ctaAll: 'Connect wallet untuk sapu semuanya', ctaReclaim: 'Connect wallet untuk ambil kembali',
      trust: 'Tanpa seed phrase · Kamu setujui setiap item · Tanpa kontrak milik kami', trustLink: 'Kenapa aman',
      card: '🪦 Buka kartu wallet yang bisa dibagikan', estimate: 'Perkiraan. Kamu lihat setiap item dan tanda tangani setiap transaksi di wallet kamu sendiri.',
    },
  },
  {
    slug: 'tr',
    lang: 'tr',
    title: 'Solana cüzdanında kilitli SOL\'u geri al · SolanaSweeper',
    description: 'Boş token hesapları ve ölü memecoinler SOL\'unu kilitli tutuyor. Cüzdan bağlamadan kontrol et, SOL-E geri getirsin.',
    h1: 'Ölü memecoinler hâlâ SOL\'unu tutuyor',
    sub: 'Her token aldığında Solana bir hesap açar ve bir depozito (rent) kilitler. Coini satmak o SOL\'u geri getirmez. SOL-E onu bulur ve cüzdanına geri gönderir.',
    points: [
      { h: 'Boş hesapları kapat', p: 'Eski hesap başına 0.00204 SOL\'a kadar. Çok memecoin trade ettiysen hızla birikir.' },
      { h: 'Tuttuğun tokenlarda fazla rent', p: 'Eylül 2026\'dan önce açılan hesaplar artık gerekenden yaklaşık 0.0013 SOL fazla tutuyor. Farkı çekiyoruz, hesap ve tokenlar yerinde kalıyor.' },
      { h: 'Dust\'ı SOL\'a çevir', p: 'Yakmak yerine Jupiter üzerinden SOL\'a satıyoruz. Ücret satıştan sadece %2,55.' },
    ],
    safety: 'Non-custodial: anahtarların cüzdanından çıkmaz, her işlemi kendin imzalarsın. Ücret: geri alınan rent\'in %10\'u, dust satışının %2,55\'i.',
    checkerHint: 'Bağlanmadan kontrol etmek için cüzdan adresini yapıştır.',
    faq: [
      { q: 'Güvenli mi?', a: 'Evet. Solana bakiyesi olan bir hesabın kapatılmasına izin vermez. Seed phrase asla istemeyiz; her işlemi cüzdanında kendin onaylarsın.' },
      { q: 'Ne kadar geri alabilirim?', a: 'Cüzdana göre değişir. 100 eski boş hesap yaklaşık 0.2 SOL eder. Önce yukarıdaki araçla kendi rakamını gör.' },
      { q: 'Hangi cüzdanlar destekleniyor?', a: 'Phantom, Solflare ve çoğu Solana cüzdanı.' },
    ],
    ui: {
      title: 'Herhangi bir cüzdanı kontrol et', subtitle: 'bağlanmak gerekmez',
      intro: 'Token hesaplarında kilitli SOL\'u ve dust\'ının değerini gör.',
      placeholder: 'cüzdan adresini yapıştır', check: 'Kontrol et', scanning: 'Zincir taranıyor…',
      errEmpty: 'Önce bir Solana cüzdan adresi yapıştır.', errInvalid: 'Bu geçerli bir Solana adresine benzemiyor.',
      errBusy: 'Şu an yoğun. Birkaç saniye sonra tekrar dene.', errNetwork: 'Bu adres taranamadı (ağ). Tekrar dene.',
      clean: 'Bu cüzdan zaten temiz: boş hesap, fazla rent veya satılacak dust yok.',
      youGetBack: 'geri alabileceğin', afterRentFee: '%10 ücret sonrası', afterSwapFee: '%{p} ücret sonrası',
      emptyOne: 'Kapatılacak {n} boş token hesabı', emptyMany: 'Kapatılacak {n} boş token hesabı',
      excessOne: 'tuttuğunuz {n} hesaptan fazla rent', excessMany: 'tuttuğunuz {n} hesaptan fazla rent',
      dustOne: 'Satılacak {n} dust token ({usd})', dustMany: 'Satılacak {n} dust token ({usd})',
      dustLabel: 'Dust', dustChecking: 'değer kontrol ediliyor…', dustUnpriced: 'fiyatlanamadı, Pro Mode\'da kontrol et',
      ctaAll: 'Cüzdanı bağla ve hepsini süpür', ctaReclaim: 'Cüzdanı bağla ve geri al',
      trust: 'Seed phrase yok · Her öğeyi sen onaylarsın · Kendi kontratımız yok', trustLink: 'Neden güvenli',
      card: '🪦 Paylaşılabilir cüzdan kartını aç', estimate: 'Tahmindir. Her öğeyi görür ve her işlemi kendi cüzdanında imzalarsın.',
    },
  },
  {
    slug: 'ru',
    lang: 'ru',
    title: 'Верните SOL, застрявший в кошельке Solana · SolanaSweeper',
    description: 'Пустые токен-аккаунты и мёртвые мемкоины держат ваш SOL. Проверьте без подключения кошелька, SOL-E вернёт его.',
    h1: 'Мёртвые мемкоины всё ещё держат ваш SOL',
    sub: 'Каждый раз, когда вы получаете токен, Solana создаёт аккаунт и блокирует депозит (rent). Продажа монеты его не возвращает. SOL-E находит этот SOL и возвращает в ваш кошелёк.',
    points: [
      { h: 'Закрыть пустые аккаунты', p: 'До 0.00204 SOL за каждый старый аккаунт. Если вы много торговали мемкоинами, сумма быстро растёт.' },
      { h: 'Излишек rent в токенах, которые вы держите', p: 'Аккаунты, открытые до сентября 2026 года, хранят примерно на 0.0013 SOL больше, чем сейчас нужно. Мы забираем разницу, аккаунт и токены остаются на месте.' },
      { h: 'Пыль в SOL', p: 'Не сжигаем, а продаём в SOL через Jupiter. Комиссия всего 2,55% от суммы продажи.' },
    ],
    safety: 'Без хранения средств: ключи не покидают ваш кошелёк, каждую транзакцию вы подписываете сами. Комиссия: 10% от возвращённого rent и 2,55% от продажи пыли.',
    checkerHint: 'Вставьте адрес кошелька, чтобы проверить без подключения.',
    faq: [
      { q: 'Это безопасно?', a: 'Да. Solana не позволяет закрыть аккаунт с ненулевым балансом. Мы никогда не просим seed-фразу, а каждую транзакцию вы подтверждаете в своём кошельке.' },
      { q: 'Сколько можно вернуть?', a: 'Зависит от кошелька. 100 старых пустых аккаунтов дают около 0.2 SOL. Сначала посмотрите свою сумму в проверке выше.' },
      { q: 'Какие кошельки поддерживаются?', a: 'Phantom, Solflare и большинство кошельков Solana.' },
    ],
    ui: {
      title: 'Проверить любой кошелёк', subtitle: 'без подключения',
      intro: 'Узнайте, сколько SOL заблокировано в ваших токен-аккаунтах и сколько стоит ваша пыль.',
      placeholder: 'вставьте адрес кошелька', check: 'Проверить', scanning: 'Сканируем блокчейн…',
      errEmpty: 'Сначала вставьте адрес кошелька Solana.', errInvalid: 'Похоже, это не адрес Solana.',
      errBusy: 'Сейчас много запросов. Попробуйте через несколько секунд.', errNetwork: 'Не удалось просканировать адрес (сеть). Попробуйте ещё раз.',
      clean: 'Этот кошелёк уже чист: нет пустых аккаунтов, излишка rent и пыли для продажи.',
      youGetBack: 'можно вернуть', afterRentFee: 'после комиссии 10%', afterSwapFee: 'после комиссии {p}%',
      emptyOne: 'Пустые токен-аккаунты к закрытию — {n}', emptyMany: 'Пустые токен-аккаунты к закрытию — {n}',
      excessOne: 'излишек rent с аккаунтов, которые вы оставляете — {n}', excessMany: 'излишек rent с аккаунтов, которые вы оставляете — {n}',
      dustOne: 'Пыль на продажу: токенов — {n} ({usd})', dustMany: 'Пыль на продажу: токенов — {n} ({usd})',
      dustLabel: 'Пыль', dustChecking: 'проверяем стоимость…', dustUnpriced: 'цену не узнать, проверьте в Pro Mode',
      ctaAll: 'Подключить кошелёк и собрать всё', ctaReclaim: 'Подключить кошелёк и вернуть',
      trust: 'Без seed-фразы · Вы одобряете каждый пункт · Без собственного контракта', trustLink: 'Почему это безопасно',
      card: '🪦 Открыть карточку кошелька для шеринга', estimate: 'Это оценка. Вы видите каждый пункт и подписываете каждую транзакцию в своём кошельке.',
    },
  },
  {
    slug: 'ng',
    lang: 'en-NG',
    title: 'Get SOL back from dead memecoins in Nigeria · SolanaSweeper',
    description: 'Every memecoin you traded left an account that still locks SOL. Check your wallet without connecting. SOL-E brings the SOL back.',
    h1: 'Your dead memecoins are still holding your SOL',
    sub: 'Every token you receive on Solana opens an account with a rent deposit inside. Selling or dumping the coin does not give that SOL back. SOL-E finds it and sends it back to your wallet. No sign-up, no bank, no KYC: just your own wallet.',
    points: [
      { h: 'Close empty accounts', p: 'Up to 0.00204 SOL per old account. Active memecoin traders often have hundreds.' },
      { h: 'Surplus rent from coins you still hold', p: 'Accounts opened before September 2026 hold about 0.0013 SOL more than Solana now requires. We withdraw the difference; the account and your tokens stay.' },
      { h: 'Turn dust into SOL', p: 'Small leftovers are sold for SOL through Jupiter instead of burned. The fee is only 2.55% of the sale.' },
    ],
    safety: 'Non-custodial: your keys never leave your wallet and you sign every transaction yourself. Fee: 10% of the rent reclaimed, 2.55% of dust sales. Share your link and earn 25% of the fee from every sweep it brings.',
    checkerHint: 'Paste a wallet address to check it without connecting.',
    faq: [
      { q: 'Is it safe?', a: 'Yes. Solana refuses to close any account that still holds tokens. We never ask for your seed phrase, and you approve every transaction in your own wallet.' },
      { q: 'How much can I get back?', a: 'It depends on the wallet. 100 old empty accounts hold about 0.2 SOL. Check your own number with the tool above first.' },
      { q: 'Which wallets work?', a: 'Phantom, Solflare and most Solana wallets, including on mobile.' },
    ],
  },
];

export function getLocale(slug: string): LocaleCopy | undefined {
  return LOCALES.find((l) => l.slug === slug);
}
