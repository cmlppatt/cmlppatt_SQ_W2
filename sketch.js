// ============================================================
// Week 2 Example 2: Platformer with Platforms Array
// ============================================================

// ------------------------------------------------------------
// PLATFORMS ARRAY
// Each platform is an object with x, y, width, and height.
// x and y are the TOP-LEFT corner (same as rect()).
//
// Storing platforms in an array means:
//   - We can loop through all of them with one for loop
//   - Adding a new platform = adding one line of data
//   - Later we can load this data from a JSON file instead
// ------------------------------------------------------------
let platforms = [
  // { x, y, w, h }
  { x: 0,   y: 610, w: 850, h: 40 }, // ground (full width floor)

  { x: 120,  y: 510, w: 120, h: 16 }, // left low platform
  { x: 300, y: 440, w: 75, h: 16 }, // left center platform
  { x: 500, y: 440, w: 50, h: 16 }, // right center platform
  { x: 620, y: 370, w: 130, h: 120, type: "ice" }, // ice cube platform

  { x: 430, y: 250, w: 110, h: 16 }, // first step platform
  { x: 380, y: 220, w: 100, h: 16 }, // second step platform
  { x: 330, y: 190, w: 100, h: 16 }, // third step platform

  { x: 60, y: 150, w: 100, h: 16 }, // top left platform
  
  
];

let player = {
  x: 100,
  y: 100,
  vx: 0,
  vy: 0,
  r: 35,

  // Movement tuning — change these to adjust how the game feels
  speed: 0.55,    // horizontal acceleration per frame
  maxSpeed: 4.5,  // maximum horizontal speed
  jumpForce: -12, // upward velocity applied when jumping (negative = upward)
  friction: 0.78, // horizontal slowdown when no key is pressed (0–1, lower = more friction)

  onGround: false, // tracks whether the player is standing on something
  onIce: false, // tracks whether the player is on an ice platform (for extra slippery movement)
};

let finishFlag = {
  x: 55,
  y: 80,
  w: 60,
  h: 80
};

let playerImg;
let bgImg;
let flagImg;
let icePlatformImg;

// ------------------------------------------------------------
// PHYSICS CONSTANTS
// Defined outside the player object so they can be shared
// across multiple objects (e.g. enemies)
// ------------------------------------------------------------
const GRAVITY = 0.6; // downward force added to vy every frame

// Platform colour stored as an array so it can be reused easily
const PLATFORM_COLOR = [116, 75, 166]; // cool purple

function preload() {
  playerImg = loadImage("assets/images/celeste_char.png");
  bgImg = loadImage("assets/images/cave_bg.png");
  flagImg = loadImage("assets/images/flag.png");
  icePlatformImg = loadImage("assets/images/ice_platform.png");
}

function setup() {
  createCanvas(850, 650);
  // Place player on top of the ground platform (index 0 in the array)
  player.y = platforms[0].y - player.r;
}

// ============================================================
// draw()
// Runs repeatedly in a loop after setup() finishes.
// Each frame we clear the background, handle input,
// apply physics, resolve collisions, and draw everything.
// ============================================================
function draw() {
  imageMode(CORNER);
  image(bgImg, 0, 0, width, height);
  handleInput();
  applyPhysics();
  resolvePlatformCollisions();
  drawPlatforms();
  drawFlag();
  drawPlayer();
  drawHUD();
}

// ------------------------------------------------------------
// handleInput()
// Checks which keys are held down this frame and updates
// the player's velocity accordingly.
// keyIsDown() returns true as long as the key is held —
// unlike keyPressed(), which only fires once per press.
// We check both arrow keys and WASD so either works.
// ------------------------------------------------------------
function handleInput() {
  let currentSpeed = player.onIce ? player.speed * 0.15 : player.speed;
  // --- Horizontal movement ---
  if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) {
    player.vx -= currentSpeed;
  }

  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) {
    player.vx += currentSpeed;
  }

  // --- Clamp horizontal speed ---
  // constrain(value, min, max) keeps a value within a range.
  // Without this, holding a key forever would accelerate infinitely.
  player.vx = constrain(player.vx, -player.maxSpeed, player.maxSpeed);
  if (
    !keyIsDown(LEFT_ARROW) &&
    !keyIsDown(65) &&
    !keyIsDown(RIGHT_ARROW) &&
    !keyIsDown(68)
  ) {
    if (player.onIce) {
      player.vx *= 1.12;
    }
    else {
      player.vx *= player.friction;
    }
  }
  // --- Jump ---
  // The player can only jump when standing on the ground (onGround = true).
  // This prevents jumping again mid-air.
  if ((keyIsDown(UP_ARROW) || keyIsDown(87)) && player.onGround) { // UP or W
    player.vy = player.jumpForce;
    player.onGround = false;
  }
}

// ------------------------------------------------------------
// applyPhysics()
// Each frame we:
//   1. Add gravity to vertical velocity (vy)
//   2. Move the player by its velocity (vx, vy)
//   3. Reset onGround so collision can set it again
//   4. Handle falling off the bottom of the canvas
// ------------------------------------------------------------
function applyPhysics() {
  // 1. Apply gravity — pulls the player down every frame
  player.vy += GRAVITY;

  // 2. Move player by its current velocity
  player.x += player.vx;
  player.y += player.vy;

  // 3. Keep player inside canvas horizontally
  player.x = constrain(player.x, player.r, width - player.r);

  // 4. If player falls below the canvas, reset to start position
  if (player.y > height + 100) {
    player.x = 100;
    player.y = platforms[0].y - player.r;
    player.vx = 0;
    player.vy = 0;
  }
  player.onGround = false; // Assume in the air until collision check says otherwise
  player.onIce = false; // assume off ice until collision check says otherwise
}

// ------------------------------------------------------------
// resolvePlatformCollisions()
// Loops through every platform and checks if the player
// is landing on top of it.
//
// The collision check asks three questions:
//   1. Is the player horizontally overlapping the platform?
//   2. Is the player falling downward (vy >= 0)?
//   3. Is the player's bottom at or below the platform top?
//
// If all three are true, we snap the player to sit on top.
// This top-only check means the player can jump through
// platforms from below, which is a common platformer pattern.
// ------------------------------------------------------------
function resolvePlatformCollisions() {
  for (let i = 0; i < platforms.length; i++) {
    let p = platforms[i];

    // Player's bounding box edges
    let playerLeft   = player.x - player.r;
    let playerRight  = player.x + player.r;
    let playerBottom = player.y + player.r;

    // Platform edges
    let platLeft  = p.x;
    let platRight = p.x + p.w;
    let platTop   = p.y;

    // 1. Check horizontal overlap
    let overlapsHorizontally = playerRight > platLeft && playerLeft < platRight;

    // 2 & 3. Check if landing on top (falling down onto the platform surface)
    // The small tolerance (+ 20) prevents the player clipping through
    // fast-moving platforms or getting stuck on edges.
    let landingOnTop =
      player.vy >= 0 &&
      playerBottom >= platTop &&
      playerBottom <= platTop + 20;

    if (overlapsHorizontally && landingOnTop) {
      player.y = platTop - player.r;
      player.vy = 0;
      player.onGround = true;

      if (p.type === "ice") {
        player.onIce = true;
        // extra slippery momentum
        // boost momentum in BOTH directions
        if (player.vx > 5) {
          player.vx *= 1.08;
        }

        if (player.vx < -5) {
          player.vx *= 1.08;
        }
      }
    }
  }
}

// ------------------------------------------------------------
// drawPlatforms()
// Loops through the platforms array and draws each one.
// This is the same loop pattern used to draw any collection
// of objects — enemies, coins, tiles, etc.
// ------------------------------------------------------------
function drawPlatforms() {
  noStroke();

  for (let i = 0; i < platforms.length; i++) {
    let p = platforms[i];

    // Bottom ground platform
    if (i === 0) {
      fill(57, 40, 77); // darker purple
    }

    // All other platforms
    else {
      fill(PLATFORM_COLOR[0], PLATFORM_COLOR[1], PLATFORM_COLOR[2]);
    }

    // Ice platform
    if (p.type === "ice") {
      image(
        icePlatformImg,
        p.x,
        p.y,
        p.w,
        p.h
      );
    }
    // Normal platforms
    else {
      rect(p.x, p.y, p.w, p.h, 6);
    }
  }
}

function drawPlayer() {
  imageMode(CENTER);
  image(
    playerImg,
    player.x,
    player.y,
    player.r * 2,
    player.r * 2
  );
  pop();
}


function drawFlag() {
  image(
    flagImg,
    finishFlag.x,
    finishFlag.y,
    finishFlag.w,
    finishFlag.h
  );
}

// ------------------------------------------------------------
// drawHUD()
// HUD = Heads Up Display.
// Shows controls on screen so the player always knows
// how to interact without needing external instructions.
// ------------------------------------------------------------
function drawHUD() {
  fill(180);
  noStroke();
  textSize(13);
  textAlign(CENTER);
  text("Move: Arrow Keys or WASD   Jump: W or Up Arrow", width / 2, 24);
}
