// ─────────────────────────────────────────────
// LEVELS
// ─────────────────────────────────────────────

const LEVELS = [
    {
        title: "POZIOM 1 — SELECT",
        description: "Pobierz wszystkie kolumny z tabeli users.",
        query: "SELECT * FROM users",
        hint: "Uzyj * zeby wybrac wszystkie kolumny"
    },
    {
        title: "POZIOM 2 — WHERE",
        description: "Filtruj rekordy warunkiem WHERE.",
        query: "SELECT * FROM users WHERE id = 1",
        hint: "WHERE filtruje wiersze po warunku"
    },
    {
        title: "POZIOM 3 — INSERT",
        description: "Wstaw nowy rekord do tabeli products.",
        query: "INSERT INTO products VALUES ( 1 , 'telefon' )",
        hint: "INSERT INTO dodaje nowe wiersze"
    },
    {
        title: "POZIOM 4 — UPDATE",
        description: "Zaktualizuj istniejacy rekord w tabeli users.",
        query: "UPDATE users SET name = 'Ala' WHERE id = 1",
        hint: "UPDATE modyfikuje istniejace wiersze"
    },
    {
        title: "POZIOM 5 — DELETE",
        description: "Usun rekord z tabeli orders.",
        query: "DELETE FROM orders WHERE id = 5",
        hint: "DELETE usuwa wiersze z tabeli"
    },
    {
        title: "WLASNY POZIOM",
        description: "Twoje zapytanie. Edytuj CUSTOM_SQL w kodzie.",
        query: "SELECT name , email FROM customers WHERE active = 1",
        hint: "Dostosuj to zapytanie w kodzie"
    }
];

const CUSTOM_SQL = "SELECT name , email FROM customers WHERE active = 1";


// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────

const FRAME_WIDTH    = 128;
const FRAME_HEIGHT   = 128;
const PLATFORM_WIDTH = 180;
const SIDE_WIDTH     = 220;
const ANIM_INTERVAL  = 150;
const ANIM_FRAMES    = 5;
const BUTTON_WIDTH   = 150;
const BUTTON_HEIGHT  = 58;
const BUTTON_H_GAP  = 14;
const BUTTON_V_GAP  = 10;
const BUTTON_START_X = 50;
const BUTTON_START_Y = 28;
const OVERLAY_BTN_W  = 220;
const OVERLAY_BTN_H  = 54;
const CAMERA_LERP    = 0.1;
const FLY_SPEED      = 2.5;
const GAME_START_DELAY = 5000;


// ─────────────────────────────────────────────
// CANVAS
// ─────────────────────────────────────────────

const canvas = document.getElementById("gameCanvas");
const ctx    = canvas.getContext("2d");


// ─────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────

let currentLevel         = 0;
let gameState            = "menu";
let customSQLInput       = "";

let sqlQuery             = "";
let words                = [];
let platforms            = [];
let wordButtons          = [];
let flyingWords          = [];
let nextExpectedIndex    = 0;

let player               = null;
let animTimer            = 0;
let animFrame            = 0;
let gameTime             = 0;
let isMoving             = false;
let currentMovementSpeed = 0;
let cameraX              = 0;
let bgTime               = 0;
let lastTime             = 0;


// ─────────────────────────────────────────────
// ANIMATIONS
// ─────────────────────────────────────────────

const sprites = {
    talking:     new Image(),
    walking:     new Image(),
    calebrating: new Image(),
    falling:     new Image(),
    block:       new Image(),
    ice:         new Image(),
    fridge:      new Image()
};

sprites.talking.src     = "./Animations/talking_anim.png";
sprites.walking.src     = "./Animations/walking_anim.png";
sprites.calebrating.src = "./Animations/celeb_anim.png";
sprites.falling.src     = "./Animations/falling_anim.png";
sprites.block.src       = "./Animations/block.png";
sprites.ice.src         = "./Animations/ice_block.png";
sprites.fridge.src      = "./Animations/fridge.png";


// ─────────────────────────────────────────────
// MENU
// ─────────────────────────────────────────────

const menuEl     = document.getElementById("menu");
const menuLevels = document.getElementById("menuLevels");

function buildMenu() {
    menuLevels.innerHTML = "";

    LEVELS.forEach((lvl, i) => {
        const btn = document.createElement("button");
        btn.className = "menu-level-btn";
        btn.innerHTML = `
            <span class="lvl-num">${i + 1}</span>
            <span class="lvl-info">
                <strong>${lvl.title}</strong>
                <em>${lvl.description}</em>
            </span>
        `;
        btn.addEventListener("click", () => startLevel(i));
        menuLevels.appendChild(btn);
    });
}

function showMenu() {
    gameState = "menu";
    menuEl.classList.remove("hidden");
}

function hideMenu() {
    menuEl.classList.add("hidden");
}

function startLevel(index) {
    if (index === 5) {
        showCustomSQLDialog();
        return;
    }

    currentLevel = index;
    hideMenu();
    gameState = "playing";
    initGame();
}


// ─────────────────────────────────────────────
// CUSTOM SQL DIALOG
// ─────────────────────────────────────────────

function showCustomSQLDialog() {
    const dialog = document.getElementById("sqlDialog");
    dialog.classList.remove("hidden");
    document.getElementById("sqlInput").value = "";
    document.getElementById("sqlInput").focus();
}

function hideCustomSQLDialog() {
    document.getElementById("sqlDialog").classList.add("hidden");
}

function startCustomLevel() {
    const raw = document.getElementById("sqlInput").value.trim();
    if (!raw) return;

    customSQLInput = raw;
    currentLevel   = 5;

    hideCustomSQLDialog();
    hideMenu();

    gameState = "playing";
    initGame();
}


// ─────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────

function initGame() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;

    const lvl = LEVELS[currentLevel];

    sqlQuery = currentLevel === 5 && customSQLInput
        ? customSQLInput
        : lvl.query;

    words = sqlQuery.split(" ").filter(w => w.length > 0);

    currentMovementSpeed = Math.max(60, 900 / words.length);
    cameraX              = 0;

    buildPlatforms();
    buildWordButtons();
    buildPlayer();

    nextExpectedIndex = 0;
    animTimer         = 0;
    animFrame         = 0;
    gameTime          = 0;
    isMoving          = false;
    flyingWords       = [];
}

function buildPlatforms() {
    platforms = [];
    let curX  = 0;

    platforms.push({
        x:              curX,
        y:              canvas.height * 0.7,
        width:          SIDE_WIDTH,
        collisionWidth: SIDE_WIDTH,
        height:         300,
        isSide:         true,
        active:         true
    });

    curX += SIDE_WIDTH;

    words.forEach(word => {
        platforms.push({
            x:              curX,
            y:              canvas.height * 0.7,
            width:          PLATFORM_WIDTH,
            collisionWidth: PLATFORM_WIDTH,
            height:         80,
            label:          word,
            active:         false,
            isSide:         false
        });
        curX += PLATFORM_WIDTH;
    });

    platforms.push({
        x:              curX,
        y:              canvas.height * 0.7,
        width:          SIDE_WIDTH,
        collisionWidth: SIDE_WIDTH,
        height:         300,
        isSide:         true,
        active:         true
    });
}

function buildWordButtons() {
    const shuffled = [...words].sort(() => Math.random() - 0.5);

    let cX = BUTTON_START_X;
    let cY = BUTTON_START_Y;

    wordButtons = shuffled.map(word => {
        if (cX + BUTTON_WIDTH > canvas.width - 50) {
            cX = BUTTON_START_X;
            cY += BUTTON_HEIGHT + BUTTON_V_GAP;
        }

        const btn = {
            label:       word,
            x:           cX,
            y:           cY,
            startX:      cX,
            startY:      cY,
            width:       BUTTON_WIDTH,
            height:      BUTTON_HEIGHT,
            used:        false,
            isReturning: false
        };

        cX += BUTTON_WIDTH + BUTTON_H_GAP;
        return btn;
    });
}

function buildPlayer() {
    player = {
        x:            20,
        y:            0,
        worldX:       20,
        width:        FRAME_WIDTH,
        height:       FRAME_HEIGHT,
        velocityY:    0,
        gravity:      2000,
        fallGravity:  1200,
        onGround:     true,
        isCelebrating: false,
        isGameOver:   false
    };

    player.y = canvas.height * 0.7 - player.height;
}


// ─────────────────────────────────────────────
// INPUT
// ─────────────────────────────────────────────

window.addEventListener("mousedown", e => {
    if (gameState === "menu") return;

    const rect = canvas.getBoundingClientRect();
    const mx   = e.clientX - rect.left;
    const my   = e.clientY - rect.top;

    if (player.isGameOver || player.isCelebrating) {
        handleEndScreenClick(mx, my);
        return;
    }

    if (flyingWords.length > 0) return;

    handleWordButtonClick(mx, my);
});

function handleEndScreenClick(mx, my) {
    const retryX = canvas.width / 2 - OVERLAY_BTN_W / 2;
    const retryY = canvas.height / 2 + 90;
    const menuX  = canvas.width / 2 - OVERLAY_BTN_W / 2;
    const menuY  = canvas.height / 2 + 158;

    if (hitTest(mx, my, retryX, retryY, OVERLAY_BTN_W, OVERLAY_BTN_H)) {
        initGame();
        return;
    }

    if (hitTest(mx, my, menuX, menuY, OVERLAY_BTN_W, OVERLAY_BTN_H)) {
        showMenu();
    }
}

function handleWordButtonClick(mx, my) {
    wordButtons.forEach(btn => {
        if (btn.used || btn.isReturning) return;
        if (!hitTest(mx, my, btn.x, btn.y, btn.width, btn.height)) return;

        const target   = platforms[nextExpectedIndex + 1];
        const isCorrect = btn.label === words[nextExpectedIndex];

        if (isCorrect) {
            btn.used = true;
            flyingWords.push(makeFlyingWord(btn, target, nextExpectedIndex + 1, false));
            nextExpectedIndex++;
        } else {
            btn.isReturning = true;
            flyingWords.push(makeFlyingWord(btn, target, null, true));
        }
    });
}

function makeFlyingWord(btn, target, platformIndex, isError) {
    return {
        label:        btn.label,
        x:            btn.x,
        y:            btn.y,
        w:            btn.width,
        h:            btn.height,
        targetWorldX: target.x,
        targetY:      target.y,
        startX:       btn.x,
        startY:       btn.y,
        progress:     0,
        platformIndex,
        isError,
        originalBtn:  isError ? btn : null
    };
}

function hitTest(mx, my, x, y, w, h) {
    return mx > x && mx < x + w && my > y && my < y + h;
}


// ─────────────────────────────────────────────
// UPDATE
// ─────────────────────────────────────────────

function update(delta) {
    const dt = delta / 1000;

    if (!player.isGameOver && !player.isCelebrating) {
        gameTime += delta;
    }

    updateFlyingWords(dt);
    updatePlayer(dt);
    updateCamera();

    animTimer += delta;
    if (animTimer >= ANIM_INTERVAL) {
        animTimer = 0;
        animFrame = (animFrame + 1) % ANIM_FRAMES;
    }
}

function updateFlyingWords(dt) {
    flyingWords.forEach((fw, idx) => {
        fw.progress += dt * FLY_SPEED;

        const targetScreenX = fw.targetWorldX - cameraX;

        if (fw.isError) {
            updateErrorWord(fw, idx, targetScreenX);
        } else {
            updateCorrectWord(fw, idx, targetScreenX);
        }
    });
}

function updateErrorWord(fw, idx, targetScreenX) {
    if (fw.progress < 1) {
        fw.x = fw.startX + (targetScreenX - fw.startX) * fw.progress;
        fw.y = fw.startY + (fw.targetY   - fw.startY)  * fw.progress;
    } else if (fw.progress < 2) {
        const p = fw.progress - 1;
        fw.x = targetScreenX + (fw.startX - targetScreenX) * p;
        fw.y = fw.targetY    + (fw.startY  - fw.targetY)   * p;
    } else {
        fw.originalBtn.isReturning = false;
        flyingWords.splice(idx, 1);
    }
}

function updateCorrectWord(fw, idx, targetScreenX) {
    const t = Math.min(fw.progress, 1);
    fw.x = fw.startX + (targetScreenX - fw.startX) * t;
    fw.y = fw.startY + (fw.targetY    - fw.startY)  * t;

    if (fw.progress >= 1) {
        platforms[fw.platformIndex].active = true;
        flyingWords.splice(idx, 1);
    }
}

function updatePlayer(dt) {
    const lastPlatform = platforms[platforms.length - 1];

    if (gameTime > GAME_START_DELAY && !player.isCelebrating && !player.isGameOver) {
        isMoving = true;
        player.worldX += currentMovementSpeed * dt;

        if (player.worldX + player.width >= lastPlatform.x + lastPlatform.width * 0.3 + 15) {
            player.isCelebrating = true;
            isMoving = false;
        }
    }

    player.velocityY += player.fallGravity * dt;
    player.y         += player.velocityY  * dt;

    resolvePlayerPlatformCollision();

    if (player.y > canvas.height) {
        player.isGameOver = true;
        isMoving = false;
    }
}

function resolvePlayerPlatformCollision() {
    const feetWorldX   = player.worldX + player.width / 2;
    let   stoodOnSomething = false;

    for (const p of platforms) {
        if (!p.active) continue;

        const cW = p.collisionWidth || p.width;

        if (
            feetWorldX >= p.x &&
            feetWorldX <= p.x + cW &&
            player.velocityY >= 0 &&
            player.y + player.height >= p.y &&
            player.y + player.height <= p.y + 50
        ) {
            player.y         = p.y - player.height;
            player.velocityY = 0;
            stoodOnSomething = true;
            break;
        }
    }

    player.onGround = stoodOnSomething;
}

function updateCamera() {
    const lastPlatform = platforms[platforms.length - 1];
    const worldEnd     = lastPlatform.x + lastPlatform.width;
    const screenCenter = canvas.width / 2 - player.width / 2;
    const targetCamX   = player.worldX - screenCenter;
    const clampedCam   = Math.max(0, Math.min(targetCamX, worldEnd - canvas.width));

    cameraX    += (clampedCam - cameraX) * CAMERA_LERP;
    player.x    = player.worldX - cameraX;
}


// ─────────────────────────────────────────────
// DRAW — PRIMITIVES
// ─────────────────────────────────────────────

function drawRoundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y,     x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h,     x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y,         x + r, y);
    ctx.closePath();
}

function drawTokenButton(label, x, y, w, h, isError) {
    ctx.save();

    drawRoundRect(x, y, w, h, 10);
    ctx.fillStyle   = isError ? "rgba(255,60,60,0.18)" : "rgba(10,28,60,0.78)";
    ctx.fill();
    ctx.strokeStyle = isError ? "#ff4444" : "rgba(100,180,255,0.75)";
    ctx.lineWidth   = 2;
    ctx.stroke();

    ctx.restore();
    ctx.save();

    ctx.font         = "bold 16px 'Courier New', monospace";
    ctx.textAlign    = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor  = isError ? "#ff4444" : "rgba(100,180,255,0.95)";
    ctx.shadowBlur   = 10;
    ctx.fillStyle    = isError ? "#ff8888" : "#dff2ff";
    ctx.fillText(label, x + w / 2, y + h / 2);

    ctx.restore();
}

function drawPlatformLabel(label, x, y, w) {
    ctx.save();
    ctx.font         = "bold 17px 'Share Tech Mono', monospace";
    ctx.textAlign    = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor  = "rgba(80,220,160,0.95)";
    ctx.shadowBlur   = 14;
    ctx.fillStyle    = "#aaffdd";
    ctx.fillText(label, x + w / 2, y + 40);
    ctx.restore();
}

function drawOverlayButton(label, x, y, w, h, dimmed) {
    ctx.save();

    drawRoundRect(x, y, w, h, 10);
    ctx.fillStyle   = "rgba(10,28,60,0.92)";
    ctx.fill();
    ctx.strokeStyle = dimmed ? "rgba(100,180,255,0.3)" : "rgba(100,180,255,0.85)";
    ctx.lineWidth   = 2;
    ctx.stroke();

    ctx.font         = "bold 18px 'Courier New', monospace";
    ctx.textAlign    = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle    = dimmed ? "#7aaac8" : "#dff2ff";
    ctx.fillText(label, x + w / 2, y + h / 2);

    ctx.restore();
}


// ─────────────────────────────────────────────
// DRAW — SCENE
// ─────────────────────────────────────────────

function drawBackground(dt) {
    bgTime += dt * 0.0004;

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0,   "#020810");
    grad.addColorStop(0.5, "#041026");
    grad.addColorStop(1,   "#020810");

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawWordButtons() {
    wordButtons.forEach(btn => {
        if (!btn.used && !btn.isReturning) {
            drawTokenButton(btn.label, btn.x, btn.y, btn.width, btn.height, false);
        }
    });
}

function drawHint() {
    const lvl = LEVELS[currentLevel];
    ctx.save();
    ctx.font      = "13px 'Courier New', monospace";
    ctx.fillStyle = "rgba(140,200,255,0.65)";
    ctx.textAlign = "left";
    ctx.fillText(lvl.hint, 16, 20);
    ctx.restore();
}

function drawPlatforms() {
    ctx.save();
    ctx.translate(-cameraX, 0);

    platforms.forEach((p, index) => {
        if (p.active) {
            ctx.drawImage(
                p.isSide ? sprites.block : sprites.ice,
                p.x, p.y, p.width, p.height
            );

            if (p.label) {
                drawPlatformLabel(p.label, p.x, p.y, p.width);
            }

            if (index === platforms.length - 1) {
                ctx.drawImage(
                    sprites.fridge,
                    p.x + p.width / 2 - 64,
                    p.y - 70,
                    128, 128
                );
            }
        } else {
            ctx.save();
            ctx.strokeStyle = "rgba(100,180,255,0.18)";
            ctx.lineWidth   = 2;
            ctx.setLineDash([6, 6]);
            ctx.strokeRect(p.x, p.y, p.width, 5);
            ctx.restore();
        }
    });

    flyingWords.forEach(fw => {
        drawTokenButton(fw.label, fw.x, fw.y, fw.w, fw.h, fw.isError);
    });

    ctx.restore();
}

function drawPlayer() {
    let activeSprite;

    if (player.isGameOver || (!player.onGround && player.velocityY > 100)) {
        activeSprite = sprites.falling;
    } else if (player.isCelebrating) {
        activeSprite = sprites.calebrating;
    } else if (isMoving) {
        activeSprite = sprites.walking;
    } else {
        activeSprite = sprites.talking;
    }

    ctx.drawImage(
        activeSprite,
        animFrame * FRAME_WIDTH, 0,
        FRAME_WIDTH, FRAME_HEIGHT,
        player.x,    player.y * 1.1,
        player.width, player.height
    );
}

function drawEndScreen() {
    ctx.fillStyle = "rgba(0,0,0,0.62)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.textAlign = "center";

    if (player.isGameOver) {
        ctx.shadowColor = "#ff3c3c";
        ctx.shadowBlur  = 28;
        ctx.fillStyle   = "#ff5555";
        ctx.font        = "bold 50px 'Courier New', monospace";
        ctx.fillText("BLAD SKLADNI!", canvas.width / 2, canvas.height / 2);
    } else {
        ctx.shadowColor = "#44ffaa";
        ctx.shadowBlur  = 28;
        ctx.fillStyle   = "#44ffaa";
        ctx.font        = "bold 44px 'Courier New', monospace";
        ctx.fillText("ZAPYTANIE WYKONANE!", canvas.width / 2, canvas.height / 2);
    }

    ctx.restore();

    const retryX = canvas.width / 2 - OVERLAY_BTN_W / 2;
    const menuX  = canvas.width / 2 - OVERLAY_BTN_W / 2;

    drawOverlayButton("ZAGRAJ PONOWNIE", retryX, canvas.height / 2 + 90,  OVERLAY_BTN_W, OVERLAY_BTN_H, false);
    drawOverlayButton("MENU",            menuX,  canvas.height / 2 + 158, OVERLAY_BTN_W, OVERLAY_BTN_H, true);
}


// ─────────────────────────────────────────────
// DRAW — FRAME
// ─────────────────────────────────────────────

function draw(dt) {
    ctx.imageSmoothingEnabled = false;

    drawBackground(dt);
    drawWordButtons();
    drawHint();
    drawPlatforms();
    drawPlayer();

    if (player.isGameOver || player.isCelebrating) {
        drawEndScreen();
    }
}


// ─────────────────────────────────────────────
// GAME LOOP
// ─────────────────────────────────────────────

function gameLoop(timestamp) {
    const delta = timestamp - (lastTime || timestamp);
    lastTime = timestamp;

    if (gameState === "playing") {
        update(delta);
        draw(delta);
    }

    requestAnimationFrame(gameLoop);
}


// ─────────────────────────────────────────────
// BOOT
// ─────────────────────────────────────────────

buildMenu();
showMenu();

sprites.talking.onload = () => requestAnimationFrame(gameLoop);

window.addEventListener("resize", () => {
    if (gameState === "playing") {
        initGame();
    }
});