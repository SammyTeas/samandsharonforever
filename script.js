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
var SPIN_SPEED = 6;                  // degrees the normal (boom) enemies spin per frame (negative = other way)

var PLAYER_HITBOX = 16;              // radius of the sandia's hitbox (the image itself is 30 from center to edge)
var ENEMY_HITBOX = 24;               // radius of an enemy's hitbox (smaller = more forgiving)
var SAFE_SPAWN_DISTANCE = 150;       // enemies won't appear closer than this to the player

var NORMAL_BACKDROP = "#8CFFC2";     // backdrop color to return to when invincibility ends
var STAR_COLORS = ["#FF5A5A", "#FFD93D", "#5AFF8C", "#5AC8FF", "#C77DFF"];   // star-power backdrop colors
var STAR_FLASH_TICKS = 3;            // backdrop changes color every this many 0.1s steps (higher = calmer)

// If your editor uses a different name for rotation, change it here (the only place it's used).
function spin(sprite, degrees) {
  sprite.angle += degrees;
}

var POWERUP_IMAGE = "powerup.png";   // power-up image (swap in your own)
var POWERUP_CHECK_SECONDS = 5;       // every this many seconds...
var POWERUP_CHANCE = 20;             // ...there's this % chance a power-up spawns (rare!)
var POWERUP_SPEED = 7;              // how fast the power-up flies across the screen (enemies top out at 9)
var INVINCIBLE_SECONDS = 8;          // how long invincibility lasts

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
    invincibleText.text = 'INVINCIBLE! YOU CAN EAT ANYTHING!!!! ' + Math.ceil(invincibleTicks / 10);
  } else {
    invincibleText.text = '';
  }

  // star-power effect: rainbow backdrop + the player flickers
  if (invincibleTicks > 0) {
    starActive = true;
    starFrame++;
    setBackdropColor(STAR_COLORS[Math.floor(starFrame / STAR_FLASH_TICKS) % STAR_COLORS.length]);
    if (starFrame % 3 == 0) {
      player.hide();
    } else {
      player.show();
    }
  } else if (starActive) {
    // invincibility just ended (or the game restarted): put everything back
    starActive = false;
    starFrame = 0;
    setBackdropColor(NORMAL_BACKDROP);
    player.show();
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
      finalText.text = 'You survived ' + timer + ' seconds';
      gameOverText.show();
      playAgainText.show();
      finalText.show();
      invincibleText.text = '';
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
