import { EVOLUTIONS, getVexForm } from './evolutions.js';

/** One line of dialogue: whose portrait, the name and title over the text, and the text. */
const say = (speaker, name, title, text) => ({ speaker, name, title, text });

export function getStageIntroDialogue(stageIndex, evoId) {
  const evo = EVOLUTIONS[evoId] || EVOLUTIONS.droplet;
  const vex = getVexForm(evoId, stageIndex);

  // AREA 1 — Stage 1-1: Prism Horizon Awakening!
  if (stageIndex === 0) {
    return [
      say('elder', 'PRISM CATALYST', 'Area 1: Sunpetal Isles',
        'When you and Vex restored the Apex Crown, a rainbow pillar pierced the sky and unveiled the Prism Horizon—six floating archipelagos!'),
      say('vex', 'VEX', 'Primordial Rival',
        'Whoa... look at this place, Pipo! A whole new dimension! Remember our deal after the Shattered Spire? First blob to reach the Prism Summit wins!'),
      say('pipo', 'PIPO', 'Droplet Blob',
        'Bloop-woohoo! Wait—the Prism Core up there shattered into six Horizon Shards! Let’s race across all six realms and restore it together!'),
      say('vex', 'VEX', 'Primordial Rival',
        'Heh—you’re on! And just like last time, whichever element you evolve into, I’m going full OPPOSITE element to beat you! Catch me if you can!'),
    ];
  }

  // AREA 2 — Stage 2-1: Sunken Temple Ruins + Opposite-Element Reveal!
  if (stageIndex === 3) {
    const isShadowPipo = vex.visual === 'holy';
    if (isShadowPipo) {
      return [
        say('vex', vex.name.toUpperCase(), `Area 2: Sunken Temple Ruins · ${vex.title}`,
          `Wait... AGAIN?! You went straight back to the Shadow path as ${evo.name}?! All over again?!`),
        say('pipo', 'PIPO', evo.name,
          'Heheh! These shadow horns look SO cool—and hey, your glowing golden halo and angel wings are back too!'),
        say('vex', vex.name.toUpperCase(), vex.title,
          'Somebody has to be the noble hero around here! Meet me at the Obelisk Courtyard—Dawn Light versus your Abyss!'),
      ];
    }
    return [
      say('vex', vex.name.toUpperCase(), `Area 2: Sunken Temple Ruins · ${vex.title}`,
        `Look at you, ${evo.name}! Classic Pipo. I already tapped the Sunken Conduits for pure ${vex.oppositeElement} power—your exact opposite!`),
      say('pipo', 'PIPO', evo.name,
        `Whoa, ${vex.name}! Counter-evolving makes our rematch even cooler!`),
      say('vex', vex.name.toUpperCase(), vex.title,
        `Wait till you see my ${vex.signatureName} in an open arena! Meet me at the Obelisk Courtyard!`),
    ];
  }

  // AREA 3 — Stage 3-1: Frostprism Glacier
  if (stageIndex === 6) {
    return [
      say('pipo', 'PIPO', `Area 3: Frostprism Glacier · ${evo.name}`,
        'Brrr—everything sparkles like floating sapphires! Careful on the slippery glacier ice!'),
      say('elder', 'PRISM CATALYST', 'Echo of the Horizon',
        'Gather Aether Shards across the frozen islands. Your Tier 3 Ascended Sovereign form is close!'),
    ];
  }

  // AREA 4 — Stage 4-1: Nimbus Archipelago
  if (stageIndex === 9) {
    return [
      say('pipo', 'PIPO', `Area 4: Nimbus Archipelago · ${evo.name}`,
        'We’re floating above a golden sunset sea of clouds! Those Boost Rings will launch us right across the sky!'),
      say('vex', vex.name.toUpperCase(), vex.title,
        'Reach the Astral Observatory and ascend to Tier 4, Pipo. I want our Skycrown rematch at full power!'),
    ];
  }

  // AREA 5 — Stage 5-1: Moonbloom Canopy
  if (stageIndex === 12) {
    return [
      say('pipo', 'PIPO', `Area 5: Moonbloom Canopy · ${evo.name}`,
        'Whoa—giant glowing twilight mushrooms drifting in the stars! Empress Lumina’s pavilion is straight ahead!'),
      say('elder', 'PRISM CATALYST', 'Prism Resonance',
        'Only Moonbloom Canopy and Prism Citadel stand before the Horizon Summit. Unlock your Tier 5 Prism Apex form!'),
    ];
  }

  // AREA 6 — Stage 6-1: Prism Citadel
  if (stageIndex === 15) {
    const isShadowPipo = vex.visual === 'holy';
    return [
      say('vex', vex.name.toUpperCase(), `Area 6: Prism Citadel · ${vex.title}`,
        isShadowPipo
        ? `Behold ${vex.name}! With six wings of Dawnlight, I’ll make sure your Shadow mischief doesn’t tip the Prism Core!`
        : `Behold ${vex.name}! Tier ${vex.tier} ${vex.oppositeElement} power—ready to test ${evo.name} at the top of the sky!`),
      say('pipo', 'PIPO', evo.name,
        isShadowPipo
        ? 'Haha, you look legendary in gold, Vex! Let’s meet at the Summit and light up the whole Horizon!'
        : 'Cross the Obsidian Causeway and meet me at the Prism Horizon, Vex!'),
    ];
  }

  // STAGE 6-3 (Index 17) — FINAL SHOWDOWN!
  if (stageIndex === 17) {
    const isShadowPipo = vex.visual === 'holy';
    return [
      say('vex', vex.name.toUpperCase(), vex.title,
        isShadowPipo
        ? `Six floating realms crossed, ${evo.name}! Dark Pipo versus Archangel Vex—let’s make this the greatest duel in the sky!`
        : `Six floating realms crossed, ${evo.name}! Your path versus my Tier ${vex.tier} ${vex.oppositeElement} power—no holding back!`),
      say('pipo', 'PIPO', evo.name,
        'This is what we raced all the way up here for! Let’s channel our clash straight into the Prism Core!'),
      say('elder', 'PRISM CATALYST', 'Battle Tip',
        'Dodge Vex’s glowing Signature Attacks and strike the 4 glowing Aether Pylons around the arena to stun Vex!'),
    ];
  }

  return null;
}

export function getBossDialogue(bossKind, type, evoId, stageIndex) {
  const evo = EVOLUTIONS[evoId] || EVOLUTIONS.droplet;
  const vex = getVexForm(evoId, stageIndex);

  if (bossKind === 'queen_buzzy') {
    if (type === 'start') {
      return [say('queen_buzzy', 'QUEEN BUZZY II', 'Area 1 Guardian · Honeycomb Matriarch',
        `Bzz-bloop! Welcome to the Sunpetal Isles, ${evo.name}! Show me your bounce before I open the Sunken Temple portal!`)];
    }
    return [
      say('queen_buzzy', 'QUEEN BUZZY II', 'Honeycomb Matriarch', 'Bzz-bravo! Take my Sunpetal Horizon Shard—the Portal to the Sunken Temple Ruins is open!'),
      say('pipo', 'PIPO', evo.name, 'Thanks, Queen Buzzy! Next stop—the Sunken Temple Ruins!'),
    ];
  }

  if (bossKind === 'king_clack') {
    if (type === 'start') {
      return [say('king_clack', 'KING CLACK', 'Area 3 Guardian · Prism Shell Sovereign',
        `CLACK-CLACK! Skating across my Frostprism Amphitheater, ${evo.name}? Jump over my Prism Quake if you can!`)];
    }
    return [
      say('king_clack', 'KING CLACK', 'Prism Shell Sovereign', 'Clack... Splendid footwork! Carry the Glacier Shard skyward into Nimbus Archipelago!'),
    ];
  }

  if (bossKind === 'empress_lumina') {
    if (type === 'start') {
      return [say('empress_lumina', 'EMPRESS LUMINA', 'Area 5 Guardian · Starwing Sovereign',
        `Radiant ${evo.name}, dance beneath the starlight of Moonbloom Canopy before you ascend to Prism Citadel!`)];
    }
    return [
      say('empress_lumina', 'EMPRESS LUMINA', 'Starwing Sovereign', 'Your spirit shines brighter than every lantern in the canopy. Prism Citadel awaits!'),
    ];
  }

  if (bossKind === 'vex_mid1') {
    if (type === 'start') {
      return [say('vex', vex.name.toUpperCase(), `Rival Clash I · ${vex.title}`,
        `Not so fast, ${evo.name}! Let’s test my ${vex.oppositeElement} power right here in the Obelisk Courtyard!`)];
    }
    return [say('vex', vex.name.toUpperCase(), 'Heading to the Glacier',
      'Whoa—you’ve gotten way sharper! Fine, I’ll see you above the clouds at Skycrown Arena!')];
  }

  if (bossKind === 'vex_mid2') {
    if (type === 'start') {
      return [say('vex', vex.name.toUpperCase(), `Rival Clash II · ${vex.title}`,
        `Round Two above the clouds, ${evo.name}! Show me if you can handle my upgraded ${vex.signatureName}!`)];
    }
    return [say('vex', vex.name.toUpperCase(), 'Racing to the Summit',
      'Gah! You really keep up with every counter I throw at you! Next time we clash—it’s atop the Prism Horizon!')];
  }

  return null;
}

export function getFinalPhaseDialogue(phase, evoId) {
  const vex = getVexForm(evoId, 17);
  const isShadowPipo = vex.visual === 'holy';

  if (phase === 2) {
    return [say('vex', vex.name.toUpperCase(),
      isShadowPipo ? 'Phase II — Radiant Ascension' : `Phase II — ${vex.oppositeElement} Surge`,
      isShadowPipo
        ? 'Dawn Wings, full power! Witness Radiant Judgment across the whole Summit!'
        : `PRISM CORE, AMPLIFY MY ${vex.oppositeElement.toUpperCase()} MIGHT! Dodge ${vex.signatureName}!`)];
  }

  if (phase === 3) {
    return [
      say('vex', vex.name.toUpperCase(),
        isShadowPipo ? 'Final Phase — Celestia Horizon' : `Final Phase — Absolute ${vex.oppositeElement}`,
        isShadowPipo
          ? 'Everything I have—six wings of pure Dawnlight—ALL AT ONCE!'
          : `NO HOLDING BACK! Pure Tier ${vex.tier} ${vex.oppositeElement} Singularity—SHOW ME EVERYTHING!`),
      say('pipo', 'PIPO', 'Final Stand',
        'Bring it on, Vex! Let’s make the whole Prism Horizon shine!'),
    ];
  }

  // Victory Epilogue Dialogue!
  return [
    say('vex', 'VEX',
      isShadowPipo ? 'Dawn & Shadow Balanced' : 'Prism Harmony',
      isShadowPipo
        ? 'Whew... Even with six golden Archangel wings, you still out-bounced me! Look—our clash charged the Prism Core!'
        : 'Huff... That was unbelievable, Pipo. Even evolving into your exact opposite, your rhythm was unstoppable—and look at the sky!'),
    say('pipo', 'PIPO',
      isShadowPipo ? 'Mischievous Prism Apex' : 'Prism Apex Guardian',
      isShadowPipo
        ? 'Heheh! Dark horns + golden angel wings = best duo in the universe! The Prism Horizon is shining brighter than ever!'
        : 'Opposite elements make the rainbow complete, Vex! Thanks for the best race across six realms!'),
    say('vex', 'VEX',
      'Primordial Partner',
      '...Heh. You win this round, Pipo. Now pick another evolution path and let’s race all six realms again!'),
  ];
}
