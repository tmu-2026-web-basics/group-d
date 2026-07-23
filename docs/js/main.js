const desktopBtn = document.getElementById('hamburgerBtn');
const mobileBtn = document.getElementById('mobileHamburgerBtn');
const panel = document.getElementById('navPanel');
const overlay = document.getElementById('navOverlay');

function toggleMenu() {
  const isOpen = panel.classList.toggle('is-open');
  overlay.classList.toggle('is-open', isOpen);
  desktopBtn.classList.toggle('is-open', isOpen);
  mobileBtn.classList.toggle('is-open', isOpen);
  desktopBtn.setAttribute('aria-expanded', isOpen);
  mobileBtn.setAttribute('aria-expanded', isOpen);
  document.body.style.overflow = isOpen ? 'hidden' : '';
}

desktopBtn.addEventListener('click', toggleMenu);
mobileBtn.addEventListener('click', toggleMenu);
overlay.addEventListener('click', toggleMenu);

document.querySelectorAll('.nav-panel a').forEach((link) => {
  link.addEventListener('click', () => {
    if (panel.classList.contains('is-open')) toggleMenu();
  });
});



const track = document.getElementById('sliderTrack');

if (track) {
    // 1. 無限ループを作るために、最初にある10枚の画像をそっくり複製して後ろに結合する
    const images = Array.from(track.children);
    images.forEach(img => {
        const clone = img.cloneNode(true);
        track.appendChild(clone);
    });

    // 2. アニメーションの初期設定
    let currentX = 0;
    const speed = 1; // 数字を大きくすると速くなります（0.5で遅く、2で速く）

    // 本来の画像10枚分が左に流れきったらリセットする基準の太さ（10枚分の横幅＋隙間）
    // 複製前の10枚の合計幅を計算
    const originalWidth = track.scrollWidth / 2;
     // 3. ループ関数（アニメーション）
    function animate() {
        currentX -= speed;

        // 元の10枚が完全に左に隠れたら、位置を「0」に一瞬で戻す
        if (Math.abs(currentX) >= originalWidth) {
            currentX = 0;
        }

        // 画像コンテナを左にずらす
        track.style.transform = `translateX(${currentX}px)`;

        // 次のフレームを描画
        requestAnimationFrame(animate);
    }

    // アニメーションを開始
    animate();
}

// 武器のパラメータ（data-atk等）から技1・技2の命中率と威力を算出
function computeSkillStats(weaponEl) {
  const atk = parseFloat(weaponEl && weaponEl.dataset.atk) || 3;
  const spd = parseFloat(weaponEl && weaponEl.dataset.spd) || 3;
  const rng = parseFloat(weaponEl && weaponEl.dataset.rng) || 3;

  const basePower = (atk / 5) * 44 + 6;
  const baseAccuracy = 0.5 + ((spd + rng) / 10) * 0.45;

  return [
    { accuracy: Math.min(0.95, baseAccuracy + 0.05), power: Math.max(1, Math.round(basePower - 6)) },
    { accuracy: Math.max(0.5, baseAccuracy - 0.05), power: Math.round(basePower + 6) },
  ];
}

/* =========================================================
   武器詳細ページ → バトルページへの武器データ引き継ぎ
   ========================================================= */
(function () {
  const fightBtn = document.getElementById('fightButton');
  if (!fightBtn) return;

  // HTMLからスキル情報を動的に抽出
  function extractSkills() {
    const skills = [];
    const weaponEl = document.querySelector('.weapon-detail');
    const stats = computeSkillStats(weaponEl);

    for (let i = 1; i <= 2; i++) {
      const techniqueEl = document.getElementById(`technique-${i === 1 ? 'one' : 'two'}`);
      if (!techniqueEl) continue;

      // 技の名前を抽出（"技1　スキル名" から "スキル名" を取得）
      const fullText = techniqueEl.textContent.trim();
      const skillName = fullText.replace(/^技\d+\s*\u3000\s*/, '');

      // 次の <p> 要素からメタ情報を取得
      const metaEl = techniqueEl.nextElementSibling;
      const meta = metaEl ? metaEl.textContent.trim() : '';

      const stat = stats[i - 1];
      skills.push({
        name: skillName,
        meta: meta,
        accuracy: stat.accuracy,
        power: stat.power,
      });
    }

    return skills;
  }

  fightBtn.addEventListener('click', () => {
    const nameEl = document.getElementById('weapon-name');
    const weapon = {
      name: nameEl ? nameEl.textContent.trim() : 'リキュア・ハザード',
      skills: extractSkills(),
    };
    try {
      sessionStorage.setItem('arsenal:selectedWeapon', JSON.stringify(weapon));
    } catch (e) {
      /* sessionStorageが使えない場合はbattle.html側の既定値にフォールバック */
    }
  });
})();

/* =========================================================
   バトル画面
   ========================================================= */
(function () {
  if (!document.body.classList.contains('page--battle')) return;

  const defaultStats = computeSkillStats({ dataset: { atk: '4', spd: '3', rng: '5' } });
  const DEFAULT_WEAPON = {
    name: 'リキュア・ハザード',
    skills: [
      { name: '宿酔', meta: '遠隔・広範囲攻撃', accuracy: defaultStats[0].accuracy, power: defaultStats[0].power },
      { name: 'ドロップ・ザ・ボトム', meta: '近距離・パワー攻撃', accuracy: defaultStats[1].accuracy, power: defaultStats[1].power },
    ],
  };

  let weapon = DEFAULT_WEAPON;
  try {
    const saved = sessionStorage.getItem('arsenal:selectedWeapon');
    if (saved) weapon = JSON.parse(saved);
  } catch (e) {
    weapon = DEFAULT_WEAPON;
  }

  const enemy = { name: '怪物 XXX', maxHP: 120, hp: 120, attack: 14 };
  const hero = { maxHP: 100, hp: 100 };
  let isOver = false;

  const weaponNameEl = document.getElementById('weaponName');
  const enemyNameEl = document.getElementById('enemyName');
  const enemyFill = document.getElementById('enemyHPFill');
  const enemyValue = document.getElementById('enemyHPValue');
  const heroFill = document.getElementById('heroHPFill');
  const heroValue = document.getElementById('heroHPValue');
  const skillsEl = document.getElementById('battleSkills');
  const logEl = document.getElementById('battleLog');
  const resultEl = document.getElementById('battleResult');
  const resultTitle = document.getElementById('battleResultTitle');
  const resultDesc = document.getElementById('battleResultDesc');
  const resultLink = document.getElementById('battleResultLink');

  function renderStatus() {
    weaponNameEl.textContent = weapon.name;
    enemyNameEl.textContent = enemy.name;

    const enemyRatio = Math.max(0, (enemy.hp / enemy.maxHP) * 100);
    const heroRatio = Math.max(0, (hero.hp / hero.maxHP) * 100);
    enemyFill.style.width = `${enemyRatio}%`;
    heroFill.style.width = `${heroRatio}%`;

    enemyValue.textContent = `HP ${enemy.hp} / ${enemy.maxHP}`;
    heroValue.textContent = `HP ${hero.hp} / ${hero.maxHP}`;
  }

  function renderSkills() {
    skillsEl.innerHTML = '';
    weapon.skills.forEach((skill, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skill-button';
      btn.innerHTML = `
        <span class="skill-button__name">技${index + 1}　${skill.name}</span>
        <span class="skill-button__meta">${skill.meta}（命中${Math.round(skill.accuracy * 100)}% / 威力${skill.power}）</span>
      `;
      btn.addEventListener('click', () => useSkill(index));
      skillsEl.appendChild(btn);
    });
  }

  function log(text) {
    const p = document.createElement('p');
    p.textContent = text;
    logEl.prepend(p);
  }

  function setSkillsDisabled(disabled) {
    skillsEl.querySelectorAll('.skill-button').forEach((btn) => {
      btn.disabled = disabled;
    });
  }

  function useSkill(index) {
    if (isOver) return;
    const skill = weapon.skills[index];
    const hit = Math.random() <= skill.accuracy;

    if (hit) {
      const damage = Math.max(1, Math.round(skill.power * (1 + Math.random() * 0.15)));
      enemy.hp = Math.max(0, enemy.hp - damage);
      log(`${skill.name}！ 敵に${damage}のダメージを与えた。`);
    } else {
      log(`${skill.name}は外れた…`);
    }

    renderStatus();
    if (checkBattleEnd()) return;

    setSkillsDisabled(true);
    setTimeout(enemyTurn, 550);
  }

  function enemyTurn() {
    const hit = Math.random() <= 0.75;

    if (hit) {
      const damage = Math.max(1, Math.round(enemy.attack * (1 + Math.random() * 0.3)));
      hero.hp = Math.max(0, hero.hp - damage);
      log(`怪物の攻撃！ ${damage}のダメージを受けた。`);
    } else {
      log('怪物の攻撃をかわした。');
    }

    renderStatus();
    if (checkBattleEnd()) return;

    setSkillsDisabled(false);
  }

  function checkBattleEnd() {
    if (enemy.hp <= 0) {
      isOver = true;
      log('怪物を倒した！ 勝利だ！');
      showResult('Victory', `${weapon.name}の力で怪物を打ち倒した。`, 'end.html', 'つづきへ');
      return true;
    }
    if (hero.hp <= 0) {
      isOver = true;
      log('あなたは倒れてしまった…');
      showResult('Defeat', 'あなたは怪物に敗れてしまった。武器を選び直そう。', 'arms.html', '武器を選び直す');
      return true;
    }
    return false;
  }

  function showResult(title, desc, href, label) {
    resultTitle.textContent = title;
    resultDesc.textContent = desc;
    resultLink.textContent = label;
    resultLink.setAttribute('href', href);
    resultEl.classList.add('is-active');
    setSkillsDisabled(true);
  }

  renderStatus();
  renderSkills();
})();