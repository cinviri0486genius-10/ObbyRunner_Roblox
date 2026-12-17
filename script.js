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
let score = 0;
let lives = 3;
let gameSpeed = 5;
let frameCount = 0;
let isPaused = false;
let isGameOver = false;
let shieldTimer = 0;
let animationId = null;

// Personaje estilo Noob de Roblox
let player = {
    x: 80,
    y: GROUND_Y - 54,
    width: 34,
    height: 54,
    vy: 0,
    gravity: 0.75,
    jumpPower: -13.5,
    grounded: true
};

let obstacles = new Array();
let gems = new Array();
let clouds = new Array(
    { x: 120, y: 50, w: 70 },
    { x: 380, y: 80, w: 90 },
    { x: 600, y: 40, w: 60 }
);

const scoreDisplay = document.getElementById("scoreDisplay");
const livesDisplay = document.getElementById("livesDisplay");
const speedDisplay = document.getElementById("speedDisplay");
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

    player.y = GROUND_Y - player.height;
    player.vy = 0;
    player.grounded = true;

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
    speedDisplay.textContent = Math.floor((gameSpeed - 4));
}

function triggerJump() {
    if (isPaused || isGameOver) return;
    if (player.grounded) {
        player.vy = player.jumpPower;
        player.grounded = false;
    }
}

document.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        triggerJump();
    }
});

gameWrapper.addEventListener("click", triggerJump);

function spawnObjects() {
    // Generar KillBricks (bloques de lava) cada cierto intervalo
    if (frameCount % 95 === 0) {
        const isTall = Math.random() > 0.65;
        const obsHeight = isTall ? 46 : 30;
        const obsWidth = isTall ? 28 : 42;
        obstacles.push({
            x: canvas.width + 20,
            y: GROUND_Y - obsHeight,
            width: obsWidth,
            height: obsHeight
        });

        // A veces poner una gema/Robux encima del obstáculo para premiar el salto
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

function update() {
    frameCount++;
    score += 0.15;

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

        // Colisión con jugador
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

    // Actualizar obstáculos de lava
    for (let i = obstacles.length - 1; i >= 0; i--) {
        const obs = obstacles[i];
        obs.x -= gameSpeed;

        // Revisar choque (con margen amigable de 4px)
        const hit =
            player.x + 4 < obs.x + obs.width - 4 &&
            player.x + player.width - 4 > obs.x + 4 &&
            player.y + 4 < obs.y + obs.height - 4 &&
            player.y + player.height - 4 > obs.y + 4;

        if (hit && shieldTimer === 0) {
            obstacles.splice(i, 1);
            isPaused = true;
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
                    shieldTimer = 180; // Invulnerabilidad temporal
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
    // Cabeza amarilla estilo Roblox
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(x + 7, y, 20, 18);
    // Ojos y sonrisa
    ctx.fillStyle = "#14171f";
    ctx.fillRect(x + 12, y + 5, 3, 3);
    ctx.fillRect(x + 19, y + 5, 3, 3);
    ctx.fillRect(x + 13, y + 11, 8, 2);

    // Torso azul
    ctx.fillStyle = "#0077b6";
    ctx.fillRect(x + 4, y + 18, 26, 20);

    // Piernas verdes
    ctx.fillStyle = "#52b788";
    ctx.fillRect(x + 5, y + 38, 10, 16);
    ctx.fillRect(x + 19, y + 38, 10, 16);

    // Escudo azul brillante si está activo
    if (shieldTimer > 0) {
        ctx.strokeStyle = "#00f5d4";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x + 17, y + 27, 34, 0, Math.PI * 2);
        ctx.stroke();
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dibujar nubes cuadradas estilo Roblox
    ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
    clouds.forEach(c => {
        ctx.fillRect(c.x, c.y, c.w, 22);
        ctx.fillRect(c.x + 12, c.y - 10, c.w - 24, 12);
    });

    // Dibujar suelo Baseplate con textura de studs (cuadritos)
    ctx.fillStyle = "#2b303a";
    ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
    ctx.fillStyle = "#00a2ff";
    ctx.fillRect(0, GROUND_Y, canvas.width, 4);

    // Dibujar gemas/Robux
    gems.forEach(g => {
        ctx.font = "20px Arial";
        ctx.fillText("💎", g.x, g.y + 16);
    });

    // Dibujar bloques de lava (KillBricks) con brillo neón
    obstacles.forEach(obs => {
        ctx.fillStyle = "#e63946";
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        ctx.strokeStyle = "#ffb703";
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
    });

    // Dibujar personaje Noob
    drawNoob(player.x, player.y);
}

function gameLoop() {
    if (isPaused || isGameOver) return;
    update();
    draw();
    animationId = requestAnimationFrame(gameLoop);
}

// Iniciar automáticamente
initGame();
