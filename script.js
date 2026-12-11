setBackdropColor("#8CFFC2")

// =====================================================
// SETTINGS (tweak these)
// =====================================================
var NORMAL_IMAGE = "boom.png";       // normal enemy image
var HOMING_IMAGES = [                // homing enemy images: each one picks a random variation
  "homing1.png",                     //   (swap in your own, add or remove as many as you like)
  "homing2.png",
  "homing3.png",
  "homing4.png"
];
var HOMING_UNLOCK_TIME = 10;         // seconds before homing enemies start appearing
var HOMING_CHANCE = 25;              // % of spawns that are homing (once unlocked)
var HOMING_SPEED = 3;                // homing enemies are slow so you can escape
var NORMAL_MIN_SPEED = 4;            // normal enemies pick a random speed
var NORMAL_MAX_SPEED = 9;            //   between these two
var ENEMY_LIFETIME = 10;             // seconds before a normal enemy disappears (homing never expire)

var POWERUP_IMAGE = "powerup.png";   // power-up image (swap in your own)
var POWERUP_CHECK_SECONDS = 5;       // every this many seconds...
var POWERUP_CHANCE = 20;             // ...there's this % chance a power-up spawns (rare!)
var POWERUP_SPEED = 14;              // how fast the power-up flies across the screen (enemies top out at 9)
var INVINCIBLE_SECONDS = 8;          // how long invincibility lasts

var DIALOGUE_IMAGE = "dialogue_box.png";  // background for the power-up explanation box
var INTRO_DELAY_SECONDS = 1.5;       // how long after the first power-up appears before the box pops up
var INTRO_SHOW_SECONDS = 6;          // how long the box stays on screen

// =====================================================
// PLAYER (mouse controlled)
// =====================================================
var player = new Image({
  url: "sandia.png",
  height: 60,
  width: 60,
  x: 0,
  y: 0
})

// =====================================================
// TEXT
// =====================================================
var gameOverText = new Text({
  x: 0, y: 80, fontFamily: "Lato", size: 30,
  color: "#0B9957", text: "Search for Skype"
});
var playAgainText = new Text({
  x: 0, y: 40, fontFamily: "Lato", size: 20,
  color: "#0B9957", text: "Like, actually search for it (press P)"
});
var finalText = new Text({
  x: 0, y: 0, fontFamily: "Lato", size: 24,
  color: "#0B9957", text: ""
});
gameOverText.hide()
playAgainText.hide()
finalText.hide()

var timerText = new Text({
  x: 0, y: maxY - 60, fontFamily: "Lato", size: 30,
  color: "red", text: "Time: 0"
});
var invincibleText = new Text({
  x: 0, y: maxY - 100, fontFamily: "Lato", size: 24,
  color: "purple", text: ""
});

// =====================================================
// STATE
// =====================================================
var enemies = [];
var timer = 0;             // seconds survived
var invincibleTicks = 0;   // counts down in 0.1s steps while invincible

var introShown = false;    // true once the first power-up has appeared (only explain it once)
var introDelayTicks = 0;   // counts down (0.1s steps) until the explanation box appears
var introShowTicks = 0;    // counts down (0.1s steps) until the explanation box goes away
var introObjects = [];     // the box, icon and text lines

// =====================================================
// POWER-UP EXPLANATION BOX
// =====================================================
function showIntro() {
  var boxWidth = Math.min(560, (maxX * 2) - 40);
  var boxHeight = 170;
  var boxY = minY + (boxHeight / 2) + 20;   // sits near the bottom of the screen

  // created now so they draw on top of everything already on screen
  var box = new Image({
    url: DIALOGUE_IMAGE, width: boxWidth, height: boxHeight, x: 0, y: boxY
  });
  var icon = new Image({
    url: POWERUP_IMAGE, width: 36, height: 36, x: -95, y: boxY + 58
  });
  var title = new Text({
    x: 0, y: boxY + 58, fontFamily: "Lato", size: 22,
    color: "#0B9957", text: "POWER-UP!"
  });
  var line1 = new Text({
    x: 0, y: boxY + 20, fontFamily: "Lato", size: 16,
    color: "black", text: "Touch it to become invincible"
  });
  var line2 = new Text({
    x: 0, y: boxY - 8, fontFamily: "Lato", size: 16,
    color: "black", text: "for " + INVINCIBLE_SECONDS + " seconds. Crash into"
  });
  var line3 = new Text({
    x: 0, y: boxY - 36, fontFamily: "Lato", size: 16,
    color: "black", text: "homing enemies to destroy them!"
  });

  introObjects = [box, icon, title, line1, line2, line3];
}

function hideIntro() {
  introObjects.forEach(obj => obj.hide());
  introObjects = [];
  introDelayTicks = 0;
  introShowTicks = 0;
}

// =====================================================
// TIMER + INVINCIBILITY COUNTDOWN
// =====================================================
every(1, "second", () => {
  timer++;
  timerText.text = 'Time: ' + timer;
});

every(0.1, "seconds", () => {
  if (invincibleTicks > 0) {
    invincibleTicks--;
  }

  // explanation box: wait a moment, show it, then hide it again
  if (introDelayTicks > 0) {
    introDelayTicks--;
    if (introDelayTicks == 0) {
      showIntro();
      introShowTicks = INTRO_SHOW_SECONDS * 10;
    }
  }
  if (introShowTicks > 0) {
    introShowTicks--;
    if (introShowTicks == 0) {
      hideIntro();
    }
  }

  if (invincibleTicks > 0) {
    invincibleText.text = 'INVINCIBLE! ' + Math.ceil(invincibleTicks / 10);
  } else {
    invincibleText.text = '';
  }
});

// =====================================================
// PLAYER FOLLOWS THE MOUSE
// =====================================================
forever(() => {
  player.x = mouseX;
  player.y = mouseY;
});

// =====================================================
// SPAWNING
// =====================================================
every(0.5, "seconds", () => {
  var kind = "normal";
  if (timer >= HOMING_UNLOCK_TIME && random(1, 100) <= HOMING_CHANCE) {
    kind = "homing";
  }

  var url = NORMAL_IMAGE;
  var speed = random(NORMAL_MIN_SPEED, NORMAL_MAX_SPEED);   // normal enemies vary in speed

  if (kind == "homing") {
    url = HOMING_IMAGES[random(1, HOMING_IMAGES.length) - 1];   // random variation
    speed = HOMING_SPEED;
  }

  var enemy = new Image({
    url: url, height: 60, width: 60, x: 0, y: 0
  });
  enemy.kind = kind;
  enemy.speed = speed;
  enemy.spawnTime = timer;
  enemy.dead = false;

  var side = random(1, 4);
  if (side == 1) { enemy.x = randomX(); enemy.y = maxY; }
  if (side == 2) { enemy.x = randomX(); enemy.y = minY; }
  if (side == 3) { enemy.x = maxX; enemy.y = randomY(); }
  if (side == 4) { enemy.x = minX; enemy.y = randomY(); }

  enemy.pointTowards(player.x, player.y);
  enemies.push(enemy);
});

// =====================================================
// POWER-UP SPAWNING (rare)
// =====================================================
every(POWERUP_CHECK_SECONDS, "seconds", () => {
  // only one power-up at a time, and none while already invincible
  var alreadyOnScreen = enemies.some(e => e.kind == "powerup");
  if (alreadyOnScreen || invincibleTicks > 0) return;
  if (random(1, 100) > POWERUP_CHANCE) return;

  var powerup = new Image({
    url: POWERUP_IMAGE, height: 50, width: 50, x: 0, y: 0
  });
  powerup.kind = "powerup";
  powerup.speed = POWERUP_SPEED;
  powerup.spawnTime = timer;
  powerup.dead = false;

  var side = random(1, 4);
  if (side == 1) { powerup.x = randomX(); powerup.y = maxY; }
  if (side == 2) { powerup.x = randomX(); powerup.y = minY; }
  if (side == 3) { powerup.x = maxX; powerup.y = randomY(); }
  if (side == 4) { powerup.x = minX; powerup.y = randomY(); }

  powerup.pointTowards(player.x, player.y);
  enemies.push(powerup);

  // first time a power-up shows up: explain it shortly afterwards
  if (!introShown) {
    introShown = true;
    introDelayTicks = Math.round(INTRO_DELAY_SECONDS * 10);
  }
});

// =====================================================
// ENEMY MOVEMENT + CLEANUP
// =====================================================
forever(() => {
  enemies.forEach(enemy => {
    if (enemy.kind == "homing") {
      enemy.pointTowards(player.x, player.y);
    }
    enemy.move(enemy.speed);

    // remove normal enemies that have been around too long (homing ones never expire)
    if (enemy.kind != "homing" && timer - enemy.spawnTime > ENEMY_LIFETIME) {
      enemy.dead = true;
      enemy.delete();
    }
  });
  enemies = enemies.filter(e => !e.dead);
});

// =====================================================
// COLLISIONS
// =====================================================
forever(() => {
  enemies.forEach(enemy => {
    if (enemy.dead) return;
    if (!enemy.touching(player)) return;

    if (enemy.kind == "powerup") {
      // grab the power-up: invincible for a while
      invincibleTicks = INVINCIBLE_SECONDS * 10;
      enemy.dead = true;
      enemy.delete();
    } else if (invincibleTicks > 0) {
      // invincible: homing enemies get destroyed, normal ones pass harmlessly
      if (enemy.kind == "homing") {
        enemy.dead = true;
        enemy.delete();
      }
    } else {
      // game over
      finalText.text = 'You survived ' + timer + ' seconds';
      gameOverText.show();
      playAgainText.show();
      finalText.show();
      invincibleText.text = '';
      hideIntro();
      player.hide();
      freeze();
    }
  });
  enemies = enemies.filter(e => !e.dead);
});

// =====================================================
// RESTART (press P)
// =====================================================
forever(() => {
  if (keysDown.includes("P")) {
    player.show();
    gameOverText.hide();
    playAgainText.hide();
    finalText.hide();
    enemies.forEach(enemy => enemy.delete());
    enemies = [];
    timer = 0;
    invincibleTicks = 0;
    invincibleText.text = '';
    hideIntro();
    timerText.text = 'Time: 0';
    defrost();
  }
});

// =====================================================
// KEEP PLAYER ON SCREEN
// =====================================================
forever(() => {
  if (player.x > maxX) { player.x = maxX; }
  if (player.x < minX) { player.x = minX; }
  if (player.y > maxY) { player.y = maxY; }
  if (player.y < minY) { player.y = minY; }
});
