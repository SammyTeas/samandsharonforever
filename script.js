setBackdropColor("#8CFFC2")

// =====================================================
// SETTINGS (tweak these)
// =====================================================
var NORMAL_IMAGE = "boom.png";       // normal enemy image
var HOMING_IMAGES = [                // homing enemy images: each one picks a random variation
  "homing.png",                     //   (swap in your own, add or remove as many as you like)
  "homing2.png",
  "homing3.png",
  "homing4.png"
];
var HOMING_UNLOCK_TIME = 10;         // seconds before homing enemies start appearing
var HOMING_CHANCE = 25;              // % of spawns that are homing (once unlocked)
var HOMING_SPEED = 3;                // homing enemies are slow so you can escape
var NORMAL_MIN_SPEED = 5;            // normal enemies pick a random speed
var NORMAL_MAX_SPEED = 10;            //   between these two
var ENEMY_LIFETIME = 10;             // seconds before a normal enemy disappears (homing never expire)
var SPIN_SPEED = 6;                  // degrees the normal (boom) enemies spin per frame (negative = other way)

var PLAYER_HITBOX = 16;              // radius of the sandia's hitbox (the image itself is 30 from center to edge)
var ENEMY_HITBOX = 24;               // radius of an enemy's hitbox (smaller = more forgiving)
var SAFE_SPAWN_DISTANCE = 150;       // enemies won't appear closer than this to the player
var STAR_FLASH_TICKS = 3;            // the INVINCIBLE! text blinks every this many 0.1s steps (higher = slower)

// If your editor uses a different name for rotation, change it here (the only place it's used).
function spin(sprite, degrees) {
  sprite.angle += degrees;
}

var POWERUP_IMAGE = "powerup.png";   // power-up image (swap in your own)
var POWERUP_CHECK_SECONDS = 5;       // every this many seconds...
var POWERUP_CHANCE = 20;             // ...there's this % chance a power-up spawns (rare!)
var POWERUP_SPEED = 7;              // how fast the power-up flies across the screen (enemies top out at 9)
var INVINCIBLE_SECONDS = 8;          // how long invincibility lasts
var COUNTDOWN_SIZE = 260;            // size of the big invincibility countdown number
var COUNTDOWN_STEPS = 6;             // brightness steps used for the fade (more = smoother)
var COUNTDOWN_BACKDROP = [140, 255, 194];   // RGB of your backdrop color (#8CFFC2): the number fades to this
var COUNTDOWN_PEAK = [160, 100, 235];       // RGB of the number at its brightest

// =====================================================
// INVINCIBLE COUNTDOWN: a big number that fades in and out once per second.
// Created before the player so it sits behind the player and the enemies.
// (Fading is done with several pre-colored copies, one shown at a time.)
// =====================================================
var countdownTexts = [];   // one Text per brightness step (index 0 = dimmest)

function toHex(r, g, b) {
  return "#" + [r, g, b].map(v => ("0" + Math.round(v).toString(16)).slice(-2)).join("");
}

function buildCountdown() {
  for (var step = 1; step <= COUNTDOWN_STEPS; step++) {
    var t = step / COUNTDOWN_STEPS;
    var color = toHex(
      COUNTDOWN_BACKDROP[0] + (COUNTDOWN_PEAK[0] - COUNTDOWN_BACKDROP[0]) * t,
      COUNTDOWN_BACKDROP[1] + (COUNTDOWN_PEAK[1] - COUNTDOWN_BACKDROP[1]) * t,
      COUNTDOWN_BACKDROP[2] + (COUNTDOWN_PEAK[2] - COUNTDOWN_BACKDROP[2]) * t
    );
    var countdownText = new Text({
      x: 0, y: 0, fontFamily: "Lato", size: COUNTDOWN_SIZE,
      color: color, text: ""
    });
    countdownText.hide();
    countdownTexts.push(countdownText);
  }
}
buildCountdown();

// Called every 0.1s. Each whole second fades in to the middle of the second, then back out.
function updateCountdown() {
  var level = 0;
  var number = 0;
  if (invincibleTicks > 0) {
    number = Math.ceil(invincibleTicks / 10);
    var phase = (10 - ((invincibleTicks - 1) % 10)) / 10;   // 0.1 ... 1.0 through each second
    level = Math.round(Math.sin(Math.PI * phase) * COUNTDOWN_STEPS);
  }
  for (var k = 0; k < countdownTexts.length; k++) {
    if (level == k + 1) {
      countdownTexts[k].text = String(number);
      countdownTexts[k].show();
    } else {
      countdownTexts[k].hide();
    }
  }
}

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
// HIDE THE MOUSE CURSOR while playing, so only the sandia shows.
// It comes back on the game-over screen and goes away again on restart.
// =====================================================
var HIDE_CURSOR = true;      // set to false if the cursor disappears somewhere you don't want it to
var cursorStyle = null;

function setCursorHidden(hidden) {
  if (!HIDE_CURSOR) { return; }
  try {
    if (hidden && cursorStyle == null) {
      cursorStyle = document.createElement("style");
      cursorStyle.textContent = "* { cursor: none !important; }";
      (document.head || document.documentElement).appendChild(cursorStyle);
    } else if (!hidden && cursorStyle != null) {
      cursorStyle.remove();
      cursorStyle = null;
    }
  } catch (e) {
    // this editor doesn't allow it: the cursor just stays visible
  }
}
setCursorHidden(true);

// =====================================================
// TEXT
// =====================================================
var gameOverText = new Text({
  x: 0, y: 80, fontFamily: "Lato", size: 30,
  color: "#0B9957", text: "GAME OVER"
});
var playAgainText = new Text({
  x: 0, y: 40, fontFamily: "Lato", size: 20,
  color: "#0B9957", text: "PLAY AGAIN? (press P)"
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
// LEADERBOARD (saved in this browser only)
// =====================================================
var LEADERBOARD_KEY = "sandiaLeaderboard";
var LEADERBOARD_SIZE = 10;      // how many scores to keep and show (the heading says "Top 10 times")
var LEADERBOARD_COLUMNS = 1;    // 1 = a single centred column; use 2 to split the list side by side
var LEADERBOARD_COLOR = "#1B3FA0";   // leaderboard text color (a deep blue, different from the other text)
var LEADERBOARD_Y = -40;        // y of the heading; the rows go downward from here
var MAX_NAME_LENGTH = 12;       // longer names get cut off
var LEADERBOARD_DEBUG = false;  // set to true to show a red status line on the game-over screen (for troubleshooting)

var gameOver = false;           // makes sure one crash is only recorded once
var leaderboard = loadLeaderboard();

var leaderboardTitle = new Text({
  x: 0, y: LEADERBOARD_Y, fontFamily: "Lato", size: 22,
  color: LEADERBOARD_COLOR, text: "Top " + LEADERBOARD_SIZE + " times"
});
var debugText = new Text({
  x: 0, y: LEADERBOARD_Y + 22, fontFamily: "Lato", size: 14,
  color: "red", text: ""
});
debugText.hide();

function debugLeaderboard(message) {
  if (!LEADERBOARD_DEBUG) { return; }
  debugText.text = message;
  debugText.show();
  console.log(message);
}

var leaderboardLines = [];
buildLeaderboardLines();
hideLeaderboard();
if (LEADERBOARD_DEBUG) {
  console.log("Leaderboard ready:", leaderboard.length, "saved entries;",
    "screen x", minX, "to", maxX, "and y", minY, "to", maxY);
}

function buildLeaderboardLines() {
  var rowsPerColumn = Math.ceil(LEADERBOARD_SIZE / LEADERBOARD_COLUMNS);
  var screenWidth = maxX - minX;

  // fit the rows between the heading and the bottom of the screen
  var firstRowY = LEADERBOARD_Y - 28;
  var spacing = (firstRowY - (minY + 12)) / Math.max(1, rowsPerColumn - 1);
  spacing = Math.max(14, Math.min(26, spacing));
  var fontSize = Math.max(10, Math.min(18, Math.floor(spacing * 0.7)));

  for (var row = 0; row < LEADERBOARD_SIZE; row++) {
    var column = Math.floor(row / rowsPerColumn);   // fills down each column in order
    var rowInColumn = row % rowsPerColumn;
    leaderboardLines.push(new Text({
      // columns are spread evenly around the middle of the screen (x = 0)
      x: (column - (LEADERBOARD_COLUMNS - 1) / 2) * (screenWidth / LEADERBOARD_COLUMNS),
      y: firstRowY - (rowInColumn * spacing),
      fontFamily: "Lato", size: fontSize,
      color: LEADERBOARD_COLOR, text: ""
    }));
  }
}

function loadLeaderboard() {
  try {
    var saved = localStorage.getItem(LEADERBOARD_KEY);
    if (saved) {
      var list = JSON.parse(saved);
      if (Array.isArray(list)) {
        return list.slice(0, LEADERBOARD_SIZE);
      }
    }
  } catch (e) {
    // storage unavailable or corrupted: start with an empty board
  }
  return [];
}

function saveLeaderboard() {
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(leaderboard));
  } catch (e) {
    // storage unavailable: the board still works until the page is closed
  }
}

function showLeaderboard() {
  if (leaderboard.length > 0) {
    leaderboardTitle.show();
  } else {
    leaderboardTitle.hide();
  }
  for (var row = 0; row < LEADERBOARD_SIZE; row++) {
    if (row < leaderboard.length) {
      leaderboardLines[row].text = (row + 1) + ". " + leaderboard[row].name + " - " + leaderboard[row].time + "s";
      leaderboardLines[row].show();
    } else {
      leaderboardLines[row].hide();   // unused slots stay empty
    }
  }
}

function hideLeaderboard() {
  debugText.hide();
  leaderboardTitle.hide();
  for (var row = 0; row < leaderboardLines.length; row++) {
    leaderboardLines[row].hide();
  }
}

// Asks for a name if the time makes the top list, saves it, then shows the board.
function submitScore(seconds) {
  if (!gameOver) { return; }   // the player already restarted

  var lowest = leaderboard.length > 0 ? leaderboard[leaderboard.length - 1].time : 0;
  var makesIt = seconds > 0 && (leaderboard.length < LEADERBOARD_SIZE || seconds > lowest);
  var debugNote = "score did not qualify";

  if (makesIt) {
    var name = null;
    debugNote = "name box cancelled or blocked";
    try {
      name = prompt("You made the leaderboard with " + seconds + " seconds! Enter your name:", "");
    } catch (e) {
      name = null;
    }
    // pressing Cancel skips saving; a blank name is saved as Anonymous
    if (name !== null && name !== undefined) {
      name = String(name).trim().slice(0, MAX_NAME_LENGTH);
      if (name == "") { name = "Anonymous"; }
      leaderboard.push({ name: name, time: seconds });
      leaderboard.sort((a, b) => b.time - a.time);
      leaderboard = leaderboard.slice(0, LEADERBOARD_SIZE);
      debugNote = "saved as " + name;
      saveLeaderboard();
    }
  }
  showLeaderboard();

  debugLeaderboard("[debug] " + debugNote + " | entries: " + leaderboard.length +
    " | first row y: " + (leaderboardLines.length > 0 ? Math.round(leaderboardLines[0].y) : "none"));
}

// =====================================================
// STATE
// =====================================================
var enemies = [];
var timer = 0;             // seconds survived
var invincibleTicks = 0;   // counts down in 0.1s steps while invincible
var starActive = false;    // true while the star-power flashing is on
var starFrame = 0;         // counts steps of the flashing effect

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
  if (invincibleTicks > 0) {
    invincibleText.text = 'INVINCIBLE! YOU CAN EAT ANYTHING!!!!';
  } else {
    invincibleText.text = '';
  }

  // star-power effect: the INVINCIBLE! text blinks slowly
  if (invincibleTicks > 0) {
    starActive = true;
    starFrame++;
    if (Math.floor(starFrame / STAR_FLASH_TICKS) % 2 == 0) {
      invincibleText.show();
    } else {
      invincibleText.hide();
    }
  } else if (starActive) {
    starActive = false;
    starFrame = 0;
    invincibleText.show();
  }

  updateCountdown();
});

// =====================================================
// PLAYER FOLLOWS THE MOUSE
// =====================================================
forever(() => {
  player.x = mouseX;
  player.y = mouseY;
});

// =====================================================
// SPAWN HELPER: put a sprite on a random screen edge, but never right on top of the player
// =====================================================
function placeAtEdge(sprite) {
  for (var tries = 0; tries < 10; tries++) {
    var side = random(1, 4);
    if (side == 1) { sprite.x = randomX(); sprite.y = maxY; }
    if (side == 2) { sprite.x = randomX(); sprite.y = minY; }
    if (side == 3) { sprite.x = maxX; sprite.y = randomY(); }
    if (side == 4) { sprite.x = minX; sprite.y = randomY(); }

    var dx = sprite.x - player.x;
    var dy = sprite.y - player.y;
    if (Math.sqrt(dx * dx + dy * dy) > SAFE_SPAWN_DISTANCE) {
      return;
    }
  }
}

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

  placeAtEdge(enemy);

  // homing enemies are never rotated, so they always stay upright
  if (kind != "homing") {
    enemy.pointTowards(player.x, player.y);
  }

  // normal enemies fly along a fixed heading so spinning doesn't change where they go
  if (kind == "normal") {
    var dx = player.x - enemy.x;
    var dy = player.y - enemy.y;
    var distance = Math.sqrt(dx * dx + dy * dy);
    if (distance == 0) { distance = 1; }
    enemy.vx = (dx / distance) * speed;
    enemy.vy = (dy / distance) * speed;
  }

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

  placeAtEdge(powerup);

  powerup.pointTowards(player.x, player.y);
  enemies.push(powerup);
});

// =====================================================
// ENEMY MOVEMENT + CLEANUP
// =====================================================
forever(() => {
  enemies.forEach(enemy => {
    if (enemy.kind == "normal") {
      // straight-line flight + spin
      enemy.x += enemy.vx;
      enemy.y += enemy.vy;
      spin(enemy, SPIN_SPEED);
    } else if (enemy.kind == "homing") {
      // chase the player by moving directly toward them, without rotating the image
      var cx = player.x - enemy.x;
      var cy = player.y - enemy.y;
      var cd = Math.sqrt(cx * cx + cy * cy);
      if (cd > 0) {
        enemy.x += (cx / cd) * enemy.speed;
        enemy.y += (cy / cd) * enemy.speed;
      }
    } else {
      enemy.move(enemy.speed);   // power-up
    }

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

    // Hit test. The power-up uses the full image so it's easy to grab; enemies use a smaller
    // circle so a spinning image's corners (or empty image padding) can't catch you unfairly.
    var hit = false;
    if (enemy.kind == "powerup") {
      hit = enemy.touching(player);
    } else {
      var hx = enemy.x - player.x;
      var hy = enemy.y - player.y;
      hit = Math.sqrt(hx * hx + hy * hy) < PLAYER_HITBOX + ENEMY_HITBOX;
    }
    if (!hit) return;

    if (enemy.kind == "powerup") {
      // grab the power-up: invincible for a while
      invincibleTicks = INVINCIBLE_SECONDS * 10;
      enemy.dead = true;
      enemy.delete();
    } else if (invincibleTicks > 0) {
      // invincible: crashing into any enemy (boom or homing) destroys it
      enemy.dead = true;
      enemy.delete();
    } else {
      // game over
      if (gameOver) { return; }   // already handled (two enemies hit in the same frame)
      gameOver = true;
      finalText.text = 'You survived ' + timer + ' seconds';
      gameOverText.show();
      playAgainText.show();
      finalText.show();
      invincibleText.text = '';
      player.hide();
      setCursorHidden(false);

      // Ask for a name and show the leaderboard BEFORE freezing, the same way the
      // GAME OVER text is shown, so everything is drawn before the game freezes.
      // (The try/catch makes sure a leaderboard problem can never stop the game ending.)
      try {
        submitScore(timer);
      } catch (e) {
        console.log("Leaderboard error:", e);
      }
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
    gameOver = false;
    hideLeaderboard();
    updateCountdown();
    setCursorHidden(true);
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
