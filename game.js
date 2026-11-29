const titleScreen = document.querySelector("#title-screen");
const levelScreen = document.querySelector("#level-screen");
const startButton = document.querySelector("#start-button");
const levelCompleteScreen = document.querySelector("#level-complete");
const continueButton = document.querySelector("#continue-button");
const completeMessage = document.querySelector("#complete-message");
const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");

const colors = {
    dark: "#2C3531",
    teal: "#116466",
    tan: "#D9B08C",
    peach: "#FFCB9A",
    mint: "#D1E8E2",
    red: "#D95D5D",
    zombie: "#8C9B72"
};

const player = {
    x: 50,
    y: 80,
    radius: 12,
    speed: 3
};

const zombies = [
    {x: 740, y: 250}
];

const zombieStartPositions = zombies.map((zombie) => ({
    x: zombie.x,
    y: zombie.y
}));

const keys = new Set();
let levelComplete = false;
let currentLevel = 1;
const walls = [
    { x: 125, y: 145, w: 105, h: 42 },
    { x: 390, y: 105, w: 105, h: 42 },
    { x: 570, y: 210, w: 105, h: 42 }
];

startButton.addEventListener("click", () => {
    titleScreen.hidden = true;
    levelScreen.hidden = false;
    gameLoop();
});

window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();

    if (gameOver && key === "r") {
        restartLevel();
        return;
    }

    if(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        event.preventDefault();
        keys.add(key);
    }
});

window.addEventListener("keyup", (event) => {
    keys.delete(event.key.toLowerCase());
});

continueButton.addEventListener("click", continueToNextLevel);

function drawStation() {
    ctx.fillStyle = colors.dark;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = colors.teal;
    ctx.lineWidth = 1;

    for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
    }

    ctx.fillStyle = colors.teal;
    ctx.fillRect(0, 0, canvas.width, 120);

    ctx.fillStyle = colors.tan;
    for (let x = 10; x < canvas.width; x += 40) {
        ctx.fillRect(x, 320, 18, 110);
    }

    ctx.fillStyle = colors.mint;
    ctx.fillRect(0, 335, canvas.width, 6);
    ctx.fillRect(0, 408, canvas.width, 6);

    ctx.fillStyle = colors.peach;
    ctx.fillRect(0, 300, canvas.width, 8);

    drawBench(125, 145);
    drawBench(390, 105);
    drawBench(570, 210);

    ctx.fillStyle = colors.teal;
    ctx.fillRect(725, 115, 48, 100);

    ctx.fillStyle = colors.peach;
    ctx.font = "bold 14px Arial";
    ctx.textAlign = "center";
    ctx.fillText("EXIT", 749, 150);

    ctx.fillStyle = colors.teal;
    ctx.fillRect(285, 20, 230, 42);

    ctx.strokeStyle = colors.mint;
    ctx.strokeRect(285, 20, 230, 42);

    ctx.fillStyle = colors.mint;
    ctx.font = "16px Arial";
    ctx.fillText("OLD RAILWAY STATION", 400, 47);

    for (const part of radioParts) {
        if (!part.collected) {
            drawRadioPart(part.x, part.y);
        }
    }

    for (const zombie of zombies) {
        drawZombie(zombie);
    }

    drawPlayer();
}

function touchesWall(x, y, wall) {
    const nearestX = Math.max(wall.x, Math.min(x, wall.x + wall.w));
    const nearestY = Math.max(wall.y, Math.min(y, wall.y + wall.h));
    const dx = x - nearestX;
    const dy = y - nearestY;

    return dx * dx + dy * dy < player.radius * player.radius;
}

const statusText = document.querySelector("#status");
const messageText = document.querySelector("#message");

const radioParts = [
    { x: 210, y: 245, collected: false },
    { x: 515, y: 155, collected: false },
    { x: 680, y: 270, collected: false }
];
let gameOver = false;
function movePlayer(dx, dy) {
    player.x += dx;

    for (const wall of walls) {
        if (touchesWall(player.x, player.y, wall)) {
            player.x -= dx;
            break;
        }
    }

    player.y += dy;

    for (const wall of walls) {
        if (touchesWall(player.x, player.y, wall)) {
            player.y -= dy;
            break;
        }
    }

    player.x = Math.max(player.radius, Math.min(canvas.width - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(canvas.height - player.radius, player.y));
}

function updatePlayer() {
    if (levelComplete || gameOver) return;
    let dx = 0;
    let dy = 0;

    if (keys.has("w") || keys.has("arrowup")) dy -= 1;
    if (keys.has("s") || keys.has("arrowdown")) dy += 1;
    if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
    if (keys.has("d") || keys.has("arrowright")) dx += 1;

    if (dx !== 0 && dy !== 0) {
        dx *= Math.SQRT1_2;
        dy *= Math.SQRT1_2;
    }

    movePlayer(dx * player.speed, dy * player.speed);

    player.x = Math.max(player.radius, Math.min(canvas.width - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(canvas.height - player.radius, player.y));

    collectRadioParts();
    checkExit();
}

function collectRadioParts() {
    for (const part of radioParts) {
        const distance = Math.hypot(player.x - part.x, player.y - part.y);
        if (!part.collected && distance < player.radius + 10) {
            part.collected = true;

            const found = radioParts.filter((radioPart) => radioPart.collected).length;
            statusText.textContent = `Radio parts: ${found}/${radioParts.length}`;
            messageText.textContent = "I found a radio part!";
        }
    }
}

function checkExit() {
    const distance = Math.hypot(player.x - 749, player.y - 165);

    if(distance >= 40) return;

    const allPartsFound = radioParts.every((part) => part.collected);

    if (allPartsFound) {
        levelComplete = true;
        levelCompleteScreen.hidden = false;
        completeMessage.textContent = `Level ${currentLevel} cleared! You escaped ${zombies.length} zombies.`;
    }
    else{
        messageText.textContent = "The exit it locked. Find all three radio parts first.";
    }
}

function drawPlayer() {
    ctx.fillStyle = colors.mint;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI*2);
    ctx.fill();

    ctx.fillStyle = colors.peach;
    ctx.beginPath();
    ctx.arc(player.x + 4, player.y - 3, 3, 0, Math.PI*2);
    ctx.fill();
}

function updateZombies() {
    if (gameOver || levelComplete) return;

    const zombieSpeed = 1.2;
    const avoidDistance = 32;

    const nextPositions = zombies.map((zombie, index) => {
        let moveX = player.x - zombie.x;
        let moveY = player.y - zombie.y;
        const chaseDistance = Math.hypot(moveX, moveY);

        if (chaseDistance > 0) {
            moveX /= chaseDistance;
            moveY /= chaseDistance;
        }

        let avoidX = 0;
        let avoidY= 0;
        for (let otherIndex = 0; otherIndex < zombies.length; otherIndex++) {
            if (otherIndex === index) continue;
            const other = zombies[otherIndex];
            const awayX = zombie.x - other.x;
            const awayY = zombie.y - other.y;
            const distance = Math.hypot(awayX, awayY);

            if (distance < avoidDistance) {
                if (distance > 0) {
                    const strength = (avoidDistance - distance) / avoidDistance;
                    avoidX += (awayX / distance)* strength;
                    avoidY += (awayY / distance) * strength;
                } else{
                    const angle = (index + 1) * 2.40;
                    avoidX += Math.cos(angle);
                    avoidY += Math.sin(angle);
                }
            }
        }

        moveX += avoidX * 1.5;
        moveY += avoidY * 1.5;

        let moveLength = Math.hypot(moveX, moveY);

        if (moveLength < 0.001) {
            moveX = player.x - zombie.x;
            moveY = player.y - zombie.y;
            moveLength = Math.hypot(moveX, moveY);
        }
        if (moveLength > 0) {
            moveX /= moveLength;
            moveY /= moveLength;
        }
        return {
            x: zombie.x + moveX * zombieSpeed,
            y: zombie.y + moveY * zombieSpeed,
        };
    });
    zombies.forEach((zombie, index) => {
        zombie.x = nextPositions[index].x;
        zombie.y = nextPositions[index].y;
    });
}

function checkZombieCollision() {
    if(gameOver || levelComplete) return;

    for (const zombie of zombies) {
        const distance = Math.hypot(player.x - zombie.x, player.y - zombie.y);

        if(distance < player.radius +12) {
            gameOver = true;
            messageText.textContent = "A zombie caught you! Press R to restart.";
            break;
        }
    }
}

function restartLevel() {
    player.x = 50;
    player.y = 80;
    levelComplete = false;
    gameOver = false;

    for (const part of radioParts) {
        part.collected = false;
    }

    zombies.forEach((zombie, index) => {
        zombie.x = zombieStartPositions[index].x;
        zombie.y = zombieStartPositions[index].y;
    });

    statusText.textContent = `Radio parts: 0/${radioParts.length}`;
    messageText.textContent = "Collect the radio parts and reach the exit.";
}

function continueToNextLevel() {
    currentLevel += 1;
    levelComplete = false;
    gameOver = false;

    player.x = 50;
    player.y = 80;

    for (const part of radioParts) {
        part.collected = false;
    }
    const spawnIndex = zombies.length;
    const angle = spawnIndex * 2.4

    const newZombie = {
        x: 400 + Math.cos(angle) * 330,
        y: 250 + Math.sin(angle) * 190
    };

    zombies.push(newZombie);
    zombieStartPositions.push({x: newZombie.x, y: newZombie.y});

    statusText.textContent = `Level ${currentLevel} - Radio parts: 0/${radioParts.length}`;
    messageText.textContent = "Collect the radio parts and reach the exit.";
    levelCompleteScreen.hidden = true;
}

function gameLoop() {
    updatePlayer();
    updateZombies();
    checkZombieCollision();
    drawStation();
    requestAnimationFrame(gameLoop);
}

function drawBench(x, y) {
    ctx.fillStyle = colors.tan;
    ctx.fillRect(x, y, 105, 18);
    ctx.fillRect(x + 8, y + 18, 8, 24);
    ctx.fillRect(x + 89, y + 18, 8, 24);
}

function drawRadioPart(x, y) {
    ctx.fillStyle = colors.red;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = colors.mint;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x + 6, y - 15);
    ctx.stroke();
}
function drawZombie(zombie) {
    ctx.fillStyle = colors.zombie;

    ctx.beginPath();
    ctx.arc(zombie.x, zombie.y - 8, 10, 0, Math.PI*2);
    ctx.fill();

    ctx.fillRect(zombie.x - 9, zombie.y, 18, 19);

    ctx.fillStyle = colors.red;

    ctx.beginPath();
    ctx.arc(zombie.x - 4, zombie.y - 9, 2, 0, Math.PI * 2);
    ctx.arc(zombie.x + 4, zombie.y - 9, 2, 0, Math.PI * 2);
    ctx.fill();
}