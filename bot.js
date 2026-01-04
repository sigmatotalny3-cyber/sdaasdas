const mineflayer = require('mineflayer');

const bot = mineflayer.createBot({
  host: 'craftplay.pl',
  username: 'K4syn1arz_',
  version: '1.20.1'
});

// KONFIGURACJA
const STAWKA_MIN = 250;
const STAWKA_MAX = 100000;

// Funkcja brania mączki do ręki
async function equipBoneMeal() {
  const item = bot.inventory.items().find(i => i.name === 'bone_meal');
  if (item) {
    await bot.equip(item, 'hand');
    return true;
  }
  return false;
}

bot.on('spawn', () => {
  console.log('Bot połączony. Logowanie...');
  setTimeout(() => {
    bot.chat('/login 213445987');
    
    // Sekwencja GUI i Warp po zalogowaniu
    setTimeout(() => startSequence(), 2000);
  }, 1000);
});

async function startSequence() {
  console.log('Otwieram menu...');
  bot.activateItem(); 

  bot.once('windowOpen', async (window) => {
    console.log('Klikam slot 24 w GUI.');
    await bot.clickWindow(24, 0, 0);

    setTimeout(() => {
      bot.chat('/warp Ladnyigorekxd');
      console.log('Teleportacja na warp. Czekam na wpłaty...');
      
      // Przygotowanie mączki do gry
      setTimeout(() => {
        bot.chat('/give K4syn1arz_ bone_meal 64');
        setTimeout(() => equipBoneMeal(), 2000);
      }, 2000);
    }, 1000);
  });
}

// GŁÓWNA OBSŁUGA WPŁAT I MATEMATYKI
bot.on('message', async (jsonMsg) => {
  const msg = jsonMsg.toString();
  
  if (msg.includes('Otrzymano') && msg.includes('od')) {
    // Regex wykrywający kwoty z przecinkami, np. $10,000 lub $100,000
    const amountMatch = msg.match(/\$([\d,]+)/);
    const sender = msg.split('od ')[1]?.replace('.', '').trim();

    if (!amountMatch || !sender) return;

    // USUWANIE PRZECINKÓW: Zmienia "10,000" na "10000"
    const rawAmountText = amountMatch[1].replace(/,/g, '');
    const amount = parseInt(rawAmountText);

    console.log(`[WPŁATA] Od: ${sender} | Kwota: ${amount}$`);

    // Sprawdzanie limitu MAX
    if (amount > STAWKA_MAX) {
      bot.chat(`/pay ${sender} ${amount}`);
      bot.chat(`/msg ${sender} Za duża kwota! Maksymalnie ${STAWKA_MAX}$.`);
      return;
    }

    // Sprawdzanie limitu MIN
    if (amount < STAWKA_MIN) {
      bot.chat(`/pay ${sender} ${amount}`);
      bot.chat(`/msg ${sender} Kwota za mała! Minimum ${STAWKA_MIN}$.`);
      return;
    }

    // Jeśli kwota jest OK - START GRY
    await playGame(sender, amount);
  }
});

async function playGame(playerNick, paidAmount) {
  // Upewnij się, że mączka jest w łapce
  await equipBoneMeal();

  const grass = bot.findBlock({
    matching: bot.registry.blocksByName.grass_block.id,
    maxDistance: 4
  });

  if (!grass) {
    bot.chat(`/msg ${playerNick} Nie widzę trawy obok siebie! Zwracam ${paidAmount}$.`);
    bot.chat(`/pay ${playerNick} ${paidAmount}`);
    return;
  }

  // Akcja: Prawy klik w trawę
  await bot.lookAt(grass.position.offset(0.5, 1, 0.5));
  await bot.activateBlock(grass);

  // Czekamy na wyrośnięcie i liczymy wynik
  setTimeout(async () => {
    const flowers = bot.findBlocks({
      matching: (block) => {
        const n = block.name.toLowerCase();
        return n.includes('flower') || n.includes('dandelion') || n.includes('poppy') || n.includes('tulip') || n.includes('azure_bluet');
      },
      maxDistance: 3,
      count: 20
    });

    const count = Math.min(flowers.length, 3);
    let winMultiplier = 0;

    // MATEMATYKA MNOŻNIKÓW
    if (count === 1) winMultiplier = 2;
    else if (count === 2) winMultiplier = 3;
    else if (count === 3) winMultiplier = 5;

    if (winMultiplier > 0) {
      const totalWin = paidAmount * winMultiplier;
      bot.chat(`/msg ${playerNick} Wyrosło kwiatków: ${count}. Wygrana x${winMultiplier}: ${totalWin}$!`);
      bot.chat(`/pay ${playerNick} ${totalWin}`);
      console.log(`[GRA] ${playerNick} wygrał ${totalWin}$ (x${winMultiplier})`);
    } else {
      bot.chat(`/msg ${playerNick} Nic nie wyrosło. Przegrałeś!`);
      console.log(`[GRA] ${playerNick} przegrał.`);
    }
  }, 1200);
}

// Logowanie błędów do konsoli
bot.on('error', (err) => console.log('Błąd bota:', err));
bot.on('kicked', (reason) => console.log('Bot wyrzucony z serwera:', reason));