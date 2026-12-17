const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Banco de preguntas de Roblox Studio y Luau
const robloxQuestions = new Array(
    {
        topic: "Propiedades de Part",
        q: "¿Qué propiedad evita que un bloque se caiga por la gravedad en Roblox Studio?",
        code: "workspace.Bloque.___ = true",
        options: new Array("Anchored", "CanCollide", "Transparency"),
        answer: 0
    },
    {
        topic: "Propiedades de Part",
        q: "¿Qué propiedad hace que un bloque sea totalmente invisible?",
        code: "parte.Transparency = ___",
        options: new Array("0", "0.5", "1"),
        answer: 2
    },
    {
        topic: "Propiedades de Part",
        q: "¿Qué propiedad desactivamos para poder atravesar una puerta secreta?",
        code: "puerta.___ = false",
        options: new Array("Anchored", "CanCollide", "CastShadow"),
        answer: 1
    },
    {
        topic: "Eventos en Luau",
        q: "¿Qué evento detecta cuando un jugador toca un bloque de lava?",
        code: "lava.___:Connect(function(hit)\n    -- código\nend)",
        options: new Array("Clicked", "Touched", "Moved"),
        answer: 1
    },
    {
        topic: "Servicios y Jerarquía",
        q: "¿Cómo se llama el servicio principal donde están todos los objetos visibles del mundo?",
        code: "local bloque = ___.Part",
        options: new Array("game.Workspace", "game.Lighting", "game.Players"),
        answer: 0
    },
    {
        topic: "Tiempo y Bucles",
        q: "¿Qué función pausa un script durante 2 segundos antes de continuar?",
        code: "___(2)",
        options: new Array("task.wait", "stop", "pause"),
        answer: 0
    },
    {
        topic: "Variables y Scripts",
        q: "¿Qué palabra clave se usa en Luau para crear una variable local?",
        code: "___ puntos = 50",
        options: new Array("var", "local", "let"),
        answer: 1
    },
    {
        topic: "Creación de Objetos",
        q: "¿Qué instrucción crea una nueva Part desde un script?",
        code: 'local p = ___("Part")',
        options: new Array("Instance.new", "Part.create", "Workspace.add"),
        answer: 0
    },
    {
        topic: "Condicionales en Lua",
        q: "¿Con qué palabra termina un bloque 'if' en Luau?",
        code: "if vida == 0 then\n    print('Oof')\n___",
        options: new Array("stop", "end", "close"),
        answer: 1
    },
    {
        topic: "Tipos de Scripts",
        q: "¿Qué tipo de script se ejecuta en la computadora de cada jugador (ej. botones UI)?",
        code: "-- Se guarda en StarterGui",
        options: new Array("Server Script", "LocalScript", "ModuleScript"),
        answer: 1
    }
);

const GROUND_Y = 265;
const STAND_HEIGHT = 54;
const DUCK_HEIGHT = 28;

let score = 0;
let lives = 3;
let gameSpeed = 5;
let frameCount = 0;
let isPaused = false;
let isGameOver = false;
let shieldTimer = 0;
let isNight = false;
let animationId = null;

// Personaje estilo Noob de Roblox
let player = {
    x: 80,
    y: GROUND_Y - STAND_HEIGHT,
    width: 34,
    height: STAND_HEIGHT,
    vy: 0,
    gravity: 0.75,
    jumpPower: -13.5,
    grounded: true,
    ducking: false
};

let obstacles = new Array();
let gems = new Array();
let clouds = new Array(
    { x: 120, y: 50, w: 70 },
    { x: 380, y: 80, w: 90 },
    { x: 600, y: 40, w: 60 }
);

// Estrellas fijas para el modo noche
let stars = new Array(
    { x: 60, y: 35 }, { x: 150, y: 70 }, { x: 240, y: 30 },
    { x: 330, y: 65 }, { x: 420, y: 25 }, { x: 510, y: 75 },
    { x: 610, y: 45 }, { x: 670, y: 85 }
);

const scoreDisplay = document.getElementById("scoreDisplay");
const livesDisplay = document.getElementById("livesDisplay");
const timeOfDayDisplay = document.getElementById("timeOfDayDisplay");
const gameWrapper = document.getElementById("gameWrapper");

const quizModal = document.getElementById("quizModal");
const modalTopic = document.getElementById("modalTopic");
const questionText = document.getElementById("questionText");
const codeSnippet = document.getElementById("codeSnippet");
const optionsContainer = document.getElementById("optionsContainer");
const feedbackText = document.getElementById("feedbackText");

const endModal = document.getElementById("endModal");
const endEmoji = document.getElementById("endEmoji");
const endTitle = document.getElementById("endTitle");
const endMessage = document.getElementById("endMessage");
function initGame() {
    cancelAnimationFrame(animationId);
    score = 0;
    lives = 3;
    gameSpeed = 5;
    frameCount = 0;
    isPaused = false;
    isGameOver = false;
    shieldTimer = 0;
    isNight = false;

    player.height = STAND_HEIGHT;
    player.y = GROUND_Y - STAND_HEIGHT;
    player.vy = 0;
    player.grounded = true;
    player.ducking = false;

    obstacles = new Array();
    gems = new Array();

    quizModal.style.display = "none";
    endModal.style.display = "none";
    updateHUD();

    gameLoop();
}

function updateHUD() {
    scoreDisplay.textContent = Math.floor(score);
    livesDisplay.textContent = lives;
    timeOfDayDisplay.textContent = isNight ? "🌙 Noche" : "☀️ Día";
}

function triggerJump() {
    if (isPaused || isGameOver) return;
    if (player.grounded) {
        if (player.ducking) setDuck(false);
        player.vy = player.jumpPower;
        player.grounded = false;
    }
}

function setDuck(state) {
    if (isPaused || isGameOver) return;
    if (state && player.grounded) {
        player.ducking = true;
        player.height = DUCK_HEIGHT;
        player.y = GROUND_Y - DUCK_HEIGHT;
    } else if (!state) {
        player.ducking = false;
        player.height = STAND_HEIGHT;
        if (player.grounded) {
            player.y = GROUND_Y - STAND_HEIGHT;
        }
    }
}

document.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        triggerJump();
    }
    if (e.code === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        setDuck(true);
    }
});

document.addEventListener("keyup", (e) => {
    if (e.code === "ArrowDown" || e.key === "s" || e.key === "S") {
        setDuck(false);
    }
});

gameWrapper.addEventListener("click", triggerJump);

function spawnObjects() {
    if (frameCount % 95 === 0) {
        // 35% de probabilidad de obstáculo aéreo (solo después de 50 puntos)
        const spawnAerial = score > 50 && Math.random() < 0.35;

        if (spawnAerial) {
            // Bloque aéreo: pasa justo por encima de la cabeza si se agacha (y = GROUND_Y - 58)
            obstacles.push({
                type: "aerial",
                x: canvas.width + 20,
                y: GROUND_Y - 62,
                width: 44,
                height: 26
            });
        } else {
            // Bloque de lava en el suelo
            const isTall = Math.random() > 0.65;
            const obsHeight = isTall ? 46 : 30;
            const obsWidth = isTall ? 28 : 42;
            obstacles.push({
                type: "ground",
                x: canvas.width + 20,
                y: GROUND_Y - obsHeight,
                width: obsWidth,
                height: obsHeight
            });

            if (Math.random() > 0.4) {
                gems.push({
                    x: canvas.width + 28,
                    y: GROUND_Y - obsHeight - 45,
                    size: 16,
                    collected: false
                });
            }
        }
    }
}

function update() {
    frameCount++;
    score += 0.15;

    // Cambio de Día y Noche cada 150 puntos
    isNight = (Math.floor(score / 150) % 2) === 1;

    // Aumentar velocidad gradualmente
    if (frameCount % 600 === 0 && gameSpeed < 10) {
        gameSpeed += 0.5;
    }

    if (shieldTimer > 0) {
        shieldTimer--;
    }

    // Física del jugador
    player.vy += player.gravity;
    player.y += player.vy;

    if (player.y >= GROUND_Y - player.height) {
        player.y = GROUND_Y - player.height;
        player.vy = 0;
        player.grounded = true;
    }

    // Mover nubes de fondo
    clouds.forEach(c => {
        c.x -= gameSpeed * 0.25;
        if (c.x + c.w < 0) c.x = canvas.width + 20;
    });

    spawnObjects();

    // Actualizar gemas
    for (let i = gems.length - 1; i >= 0; i--) {
        const g = gems[i];
        g.x -= gameSpeed;

        if (!g.collected &&
            player.x < g.x + g.size &&
            player.x + player.width > g.x &&
            player.y < g.y + g.size &&
            player.y + player.height > g.y) {
            g.collected = true;
            score += 25;
        }

        if (g.x + g.size < 0 || g.collected) {
            gems.splice(i, 1);
        }
    }

    // Actualizar obstáculos
    for (let i = obstacles.length - 1; i >= 0; i--) {
        const obs = obstacles[i];
        obs.x -= gameSpeed;

        const hit =
            player.x + 4 < obs.x + obs.width - 4 &&
            player.x + player.width - 4 > obs.x + 4 &&
            player.y + 4 < obs.y + obs.height - 4 &&
            player.y + player.height - 4 > obs.y + 4;

        if (hit && shieldTimer === 0) {
            obstacles.splice(i, 1);
            isPaused = true;
            setDuck(false);
            triggerRobloxQuestion();
            return;
        }

        if (obs.x + obs.width < 0) {
            obstacles.splice(i, 1);
        }
    }

    updateHUD();
}
function triggerRobloxQuestion() {
    const q = robloxQuestions[Math.floor(Math.random() * robloxQuestions.length)];
    modalTopic.textContent = `Tema: ${q.topic}`;
    questionText.textContent = q.q;
    codeSnippet.textContent = q.code;
    feedbackText.textContent = "";

    optionsContainer.innerHTML = "";
    q.options.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.className = "option-btn";
        btn.textContent = opt;
        btn.onclick = () => {
            const allBtns = optionsContainer.querySelectorAll("button");
            allBtns.forEach(b => b.disabled = true);

            if (idx === q.answer) {
                feedbackText.style.color = "#06d6a0";
                feedbackText.textContent = "✅ ¡Script correcto! Escudo activado por 3 seg.";
                setTimeout(() => {
                    quizModal.style.display = "none";
                    shieldTimer = 180;
                    isPaused = false;
                    gameLoop();
                }, 1000);
            } else {
                lives--;
                updateHUD();
                feedbackText.style.color = "#ff6b81";
                feedbackText.textContent = "❌ Error en el script. Pierdes 1 vida.";
                setTimeout(() => {
                    quizModal.style.display = "none";
                    if (lives <= 0) {
                        endGame();
                    } else {
                        shieldTimer = 120;
                        isPaused = false;
                        gameLoop();
                    }
                }, 1200);
            }
        };
        optionsContainer.appendChild(btn);
    });

    quizModal.style.display = "flex";
}

function endGame() {
    isGameOver = true;
    isPaused = true;
    endEmoji.textContent = "🧱 💥";
    endTitle.textContent = "¡OOF! FIN DEL OBBY";
    endMessage.textContent = `Recorriste el Obby y lograste ${Math.floor(score)} puntos.`;
    endModal.style.display = "flex";
}

function drawNoob(x, y) {
    if (player.ducking) {
        // Dibujar Noob agachado
        ctx.fillStyle = "#0077b6";
        ctx.fillRect(x + 2, y + 10, 28, 12);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(x + 14, y, 18, 14);
        ctx.fillStyle = "#14171f";
        ctx.fillRect(x + 24, y + 4, 3, 3);
        ctx.fillStyle = "#52b788";
        ctx.fillRect(x + 4, y + 22, 24, 6);
    } else {
        // Dibujar Noob de pie
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(x + 7, y, 20, 18);
        ctx.fillStyle = "#14171f";
        ctx.fillRect(x + 12, y + 5, 3, 3);
        ctx.fillRect(x + 19, y + 5, 3, 3);
        ctx.fillRect(x + 13, y + 11, 8, 2);

        ctx.fillStyle = "#0077b6";
        ctx.fillRect(x + 4, y + 18, 26, 20);

        ctx.fillStyle = "#52b788";
        ctx.fillRect(x + 5, y + 38, 10, 16);
        ctx.fillRect(x + 19, y + 38, 10, 16);
    }

    if (shieldTimer > 0) {
        ctx.strokeStyle = "#00f5d4";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x + 17, y + player.height / 2, 30, 0, Math.PI * 2);
        ctx.stroke();
    }
}

function draw() {
    // 1. Cielo de Día o Noche
    if (isNight) {
        ctx.fillStyle = "#0d1321";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Estrellas y Luna
        ctx.fillStyle = "#ffffff";
        stars.forEach(s => {
            ctx.fillRect(s.x, s.y, 2.5, 2.5);
        });
        ctx.fillStyle = "#f8f9fa";
        ctx.beginPath();
        ctx.arc(610, 55, 18, 0, Math.PI * 2);
        ctx.fill();
    } else {
        ctx.fillStyle = "#4ea8de";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Sol de Día
        ctx.fillStyle = "#ffd166";
        ctx.beginPath();
        ctx.arc(610, 55, 22, 0, Math.PI * 2);
        ctx.fill();
    }

    // 2. Nubes cuadradas estilo Roblox
    ctx.fillStyle = isNight ? "rgba(255, 255, 255, 0.12)" : "rgba(255, 255, 255, 0.65)";
    clouds.forEach(c => {
        ctx.fillRect(c.x, c.y, c.w, 22);
        ctx.fillRect(c.x + 12, c.y - 10, c.w - 24, 12);
    });

    // 3. Suelo Baseplate
    ctx.fillStyle = isNight ? "#1d2d44" : "#2b303a";
    ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
    ctx.fillStyle = "#00a2ff";
    ctx.fillRect(0, GROUND_Y, canvas.width, 4);

    // 4. Gemas
    gems.forEach(g => {
        ctx.font = "20px Arial";
        ctx.fillText("💎", g.x, g.y + 16);
    });

    // 5. Obstáculos (Suelo vs Aéreos)
    obstacles.forEach(obs => {
        if (obs.type === "aerial") {
            // Dron / Bloque volador morado con hélices
            ctx.fillStyle = "#9b5de5";
            ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
            ctx.strokeStyle = "#f15bb5";
            ctx.lineWidth = 2;
            ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
            // Hélice superior animada
            ctx.fillStyle = "#fee440";
            const bladeWidth = (frameCount % 6 < 3) ? 36 : 14;
            ctx.fillRect(obs.x + (obs.width - bladeWidth) / 2, obs.y - 5, bladeWidth, 3);
        } else {
            // Bloque de lava en suelo
            ctx.fillStyle = "#e63946";
            ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
            ctx.strokeStyle = "#ffb703";
            ctx.lineWidth = 2;
            ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
        }
    });

    // 6. Personaje Noob
    drawNoob(player.x, player.y);
}

function gameLoop() {
    if (isPaused || isGameOver) return;
    update();
    draw();
    animationId = requestAnimationFrame(gameLoop);
}

initGame();
