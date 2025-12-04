// 游戏配置
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const COLORS = [
    '#00f0f0', // I - 青色
    '#f0f000', // O - 黄色
    '#a000f0', // T - 紫色
    '#00f000', // S - 绿色
    '#f00000', // Z - 红色
    '#0000f0', // J - 蓝色
    '#f0a000'  // L - 橙色
];

// 难度配置
const DIFFICULTY_SETTINGS = {
    easy: {
        name: '简单',
        baseSpeed: 1200,  // 初始速度（毫秒）
        speedDecrease: 80, // 每级速度减少
        minSpeed: 300,    // 最低速度
        levelUp: 8        // 消除多少行升级
    },
    normal: {
        name: '普通',
        baseSpeed: 1000,
        speedDecrease: 100,
        minSpeed: 200,
        levelUp: 10
    },
    hard: {
        name: '困难',
        baseSpeed: 800,
        speedDecrease: 120,
        minSpeed: 150,
        levelUp: 12
    },
    expert: {
        name: '地狱',
        baseSpeed: 600,
        speedDecrease: 150,
        minSpeed: 100,
        levelUp: 15
    }
};

// 方块形状定义
const SHAPES = [
    [[1, 1, 1, 1]], // I
    [[1, 1], [1, 1]], // O
    [[0, 1, 0], [1, 1, 1]], // T
    [[0, 1, 1], [1, 1, 0]], // S
    [[1, 1, 0], [0, 1, 1]], // Z
    [[1, 0, 0], [1, 1, 1]], // J
    [[0, 0, 1], [1, 1, 1]]  // L
];

// 游戏模式和难度
let gameMode = 'single'; // 'single' 或 'double'
let gameDifficulty = 'normal'; // 难度等级
let playerName = ''; // 玩家名称
let gameStartTime = 0; // 游戏开始时间

// 玩家状态
let players = {
    player1: {
        board: [],
        currentPiece: null,
        nextPiece: null,
        score: 0,
        level: 1,
        lines: 0,
        difficulty: 'normal',
        gameOver: false,
        gameLoop: null,
        canvas: null,
        ctx: null,
        nextCanvas: null,
        nextCtx: null
    },
    player2: {
        board: [],
        currentPiece: null,
        nextPiece: null,
        score: 0,
        level: 1,
        lines: 0,
        difficulty: 'normal',
        gameOver: false,
        gameLoop: null,
        canvas: null,
        ctx: null,
        nextCanvas: null,
        nextCtx: null
    }
};

let gamePaused = false;

// UI元素
const modeSelector = document.getElementById('modeSelector');
const difficultySelector = document.getElementById('difficultySelector');
const gameContainer = document.getElementById('gameContainer');
const singleModeBtn = document.getElementById('singleModeBtn');
const doubleModeBtn = document.getElementById('doubleModeBtn');
const backToDifficultyBtn = document.getElementById('backToDifficultyBtn');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const backBtn = document.getElementById('backBtn');
const restartBtn = document.getElementById('restartBtn');
const backToMenuBtn = document.getElementById('backToMenuBtn');
const gameOverDiv = document.getElementById('gameOver');
const player2Section = document.getElementById('player2Section');
const leaderboardMenuBtn = document.getElementById('leaderboardMenuBtn');
const viewLeaderboardBtn = document.getElementById('viewLeaderboardBtn');
const leaderboardDiv = document.getElementById('leaderboard');
const closeLeaderboardBtn = document.getElementById('closeLeaderboardBtn');
const clearLeaderboardBtn = document.getElementById('clearLeaderboardBtn');
const playerNameInput = document.getElementById('playerNameInput');

// 加载保存的玩家名称
if (localStorage.getItem('tetris_player_name')) {
    playerNameInput.value = localStorage.getItem('tetris_player_name');
}

// 排行榜数据管理
class LeaderboardManager {
    constructor() {
        this.storageKey = 'tetris_leaderboard';
        this.maxRecords = 100; // 每个难度保存最多100条记录
    }

    // 获取排行榜数据
    getData() {
        const data = localStorage.getItem(this.storageKey);
        return data ? JSON.parse(data) : {
            all: [],
            easy: [],
            normal: [],
            hard: [],
            expert: []
        };
    }

    // 保存排行榜数据
    saveData(data) {
        localStorage.setItem(this.storageKey, JSON.stringify(data));
    }

    // 格式化时长
    formatDuration(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        
        if (hours > 0) {
            return `${hours}时${minutes}分${secs}秒`;
        } else if (minutes > 0) {
            return `${minutes}分${secs}秒`;
        } else {
            return `${secs}秒`;
        }
    }

    // 添加新记录
    addRecord(difficulty, score, level, lines, playerName, duration) {
        const data = this.getData();
        const record = {
            playerName: playerName || '匿名玩家',
            difficulty: difficulty,
            score: score,
            level: level,
            lines: lines,
            duration: duration,
            date: new Date().toISOString(),
            timestamp: Date.now()
        };

        // 添加到对应难度
        data[difficulty].push(record);
        data[difficulty].sort((a, b) => b.score - a.score);
        data[difficulty] = data[difficulty].slice(0, this.maxRecords);
        
        // 添加到综合榜
        data.all.push(record);
        data.all.sort((a, b) => b.score - a.score);
        data.all = data.all.slice(0, this.maxRecords);
        
        this.saveData(data);
        
        // 返回在对应难度中的排名
        return data[difficulty].findIndex(r => r.timestamp === record.timestamp) + 1;
    }

    // 获取指定难度的排行榜
    getLeaderboard(difficulty) {
        const data = this.getData();
        return data[difficulty] || [];
    }

    // 清空排行榜
    clear() {
        localStorage.removeItem(this.storageKey);
    }

    // 获取排名消息
    getRankMessage(rank, totalRecords) {
        if (rank === 1) {
            return '🎉 恭喜！你创造了新纪录！';
        } else if (rank <= 3) {
            return '👏 太棒了！进入前三名！';
        } else if (rank <= 10) {
            return '💪 很不错！进入前十名！';
        } else if (rank <= 50) {
            return '👍 继续努力，你会更强！';
        } else {
            return '💪 加油！下次会更好！';
        }
    }
}

const leaderboard = new LeaderboardManager();

// 方块类
class Piece {
    constructor(shape, color, playerBoard) {
        this.shape = shape;
        this.color = color;
        this.playerBoard = playerBoard;
        this.x = Math.floor(COLS / 2) - Math.floor(shape[0].length / 2);
        this.y = 0;
    }

    draw(ctx, offsetX = 0, offsetY = 0) {
        ctx.fillStyle = this.color;
        this.shape.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value) {
                    const drawX = (this.x + x) * BLOCK_SIZE + offsetX;
                    const drawY = (this.y + y) * BLOCK_SIZE + offsetY;
                    ctx.fillRect(drawX, drawY, BLOCK_SIZE - 1, BLOCK_SIZE - 1);
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                    ctx.fillRect(drawX, drawY, BLOCK_SIZE - 1, BLOCK_SIZE / 3);
                    ctx.fillStyle = this.color;
                }
            });
        });
    }

    drawPreview(ctx, canvas) {
        ctx.fillStyle = this.color;
        const offsetX = (canvas.width - this.shape[0].length * BLOCK_SIZE) / 2;
        const offsetY = (canvas.height - this.shape.length * BLOCK_SIZE) / 2;
        
        this.shape.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value) {
                    const drawX = x * BLOCK_SIZE + offsetX;
                    const drawY = y * BLOCK_SIZE + offsetY;
                    ctx.fillRect(drawX, drawY, BLOCK_SIZE - 1, BLOCK_SIZE - 1);
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                    ctx.fillRect(drawX, drawY, BLOCK_SIZE - 1, BLOCK_SIZE / 3);
                    ctx.fillStyle = this.color;
                }
            });
        });
    }

    rotate() {
        const newShape = this.shape[0].map((_, i) =>
            this.shape.map(row => row[i]).reverse()
        );
        const oldShape = this.shape;
        this.shape = newShape;
        
        if (this.collides()) {
            this.shape = oldShape;
            return false;
        }
        return true;
    }

    move(dx, dy) {
        this.x += dx;
        this.y += dy;
        
        if (this.collides()) {
            this.x -= dx;
            this.y -= dy;
            return false;
        }
        return true;
    }

    collides() {
        return this.shape.some((row, y) =>
            row.some((value, x) => {
                if (!value) return false;
                const newX = this.x + x;
                const newY = this.y + y;
                return (
                    newX < 0 ||
                    newX >= COLS ||
                    newY >= ROWS ||
                    (newY >= 0 && this.playerBoard[newY][newX])
                );
            })
        );
    }
}

// 初始化玩家
function initPlayer(playerKey) {
    const player = players[playerKey];
    player.board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    player.score = 0;
    player.level = 1;
    player.lines = 0;
    player.gameOver = false;
    player.difficulty = gameDifficulty;
    
    // 设置Canvas
    const playerNum = playerKey === 'player1' ? '1' : '2';
    player.canvas = document.getElementById(`gameCanvas${playerNum}`);
    player.ctx = player.canvas.getContext('2d');
    
    // 移动端使用触屏按钮内的canvas，桌面端使用单独的canvas
    const isMobile = window.innerWidth <= 1024;
    if (isMobile) {
        player.nextCanvas = document.getElementById(`nextCanvas${playerNum}`);
    } else {
        player.nextCanvas = document.getElementById(`nextCanvas${playerNum}Desktop`);
    }
    player.nextCtx = player.nextCanvas.getContext('2d');
    
    player.nextPiece = createRandomPiece(player.board);
    spawnPiece(playerKey);
    updateUI(playerKey);
}

// 创建随机方块
function createRandomPiece(playerBoard) {
    const index = Math.floor(Math.random() * SHAPES.length);
    return new Piece(SHAPES[index], COLORS[index], playerBoard);
}

// 生成新方块
function spawnPiece(playerKey) {
    const player = players[playerKey];
    player.currentPiece = player.nextPiece;
    player.nextPiece = createRandomPiece(player.board);
    
    if (player.currentPiece.collides()) {
        endPlayerGame(playerKey);
    }
    
    drawNextPiece(playerKey);
}

// 绘制游戏板
function drawBoard(playerKey) {
    const player = players[playerKey];
    const ctx = player.ctx;
    const canvas = player.canvas;
    
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制网格
    ctx.strokeStyle = '#222';
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
        }
    }
    
    // 绘制已固定的方块
    player.board.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                ctx.fillStyle = value;
                ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE - 1, BLOCK_SIZE - 1);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE - 1, BLOCK_SIZE / 3);
            }
        });
    });
    
    // 绘制阴影
    if (player.currentPiece) {
        drawGhost(playerKey);
    }
    
    // 绘制当前方块
    if (player.currentPiece) {
        player.currentPiece.draw(ctx);
    }
}

// 绘制阴影
function drawGhost(playerKey) {
    const player = players[playerKey];
    const ghost = new Piece(player.currentPiece.shape, player.currentPiece.color, player.board);
    ghost.x = player.currentPiece.x;
    ghost.y = player.currentPiece.y;
    
    while (!ghost.collides()) {
        ghost.y++;
    }
    ghost.y--;
    
    player.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ghost.shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                player.ctx.fillRect(
                    (ghost.x + x) * BLOCK_SIZE,
                    (ghost.y + y) * BLOCK_SIZE,
                    BLOCK_SIZE - 1,
                    BLOCK_SIZE - 1
                );
            }
        });
    });
}

// 绘制下一个方块
function drawNextPiece(playerKey) {
    const player = players[playerKey];
    player.nextCtx.fillStyle = '#f0f0f0';
    player.nextCtx.fillRect(0, 0, player.nextCanvas.width, player.nextCanvas.height);
    
    if (player.nextPiece) {
        player.nextPiece.drawPreview(player.nextCtx, player.nextCanvas);
    }
}

// 固定方块
function lockPiece(playerKey) {
    const player = players[playerKey];
    player.currentPiece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                const boardY = player.currentPiece.y + y;
                const boardX = player.currentPiece.x + x;
                if (boardY >= 0) {
                    player.board[boardY][boardX] = player.currentPiece.color;
                }
            }
        });
    });
    
    clearLines(playerKey);
    spawnPiece(playerKey);
}

// 清除完整的行
function clearLines(playerKey) {
    const player = players[playerKey];
    const settings = DIFFICULTY_SETTINGS[player.difficulty];
    let linesCleared = 0;
    
    for (let y = ROWS - 1; y >= 0; y--) {
        if (player.board[y].every(cell => cell)) {
            player.board.splice(y, 1);
            player.board.unshift(Array(COLS).fill(0));
            linesCleared++;
            y++;
        }
    }
    
    if (linesCleared > 0) {
        player.lines += linesCleared;
        const points = [0, 100, 300, 500, 800];
        player.score += points[linesCleared] * player.level;
        
        // 根据难度设置升级
        const oldLevel = player.level;
        player.level = Math.floor(player.lines / settings.levelUp) + 1;
        
        // 如果升级了，重新设置游戏速度
        if (player.level > oldLevel && player.gameLoop) {
            clearInterval(player.gameLoop);
            const newSpeed = getGameSpeed(player.difficulty, player.level);
            player.gameLoop = setInterval(() => gameLoop(playerKey), newSpeed);
        }
        
        updateUI(playerKey);
    }
}

// 获取游戏速度
function getGameSpeed(difficulty, level) {
    const settings = DIFFICULTY_SETTINGS[difficulty];
    const speed = settings.baseSpeed - (level - 1) * settings.speedDecrease;
    return Math.max(settings.minSpeed, speed);
}

// 更新UI
function updateUI(playerKey) {
    const player = players[playerKey];
    const playerNum = playerKey === 'player1' ? '1' : '2';
    document.getElementById(`difficulty${playerNum}`).textContent = DIFFICULTY_SETTINGS[player.difficulty].name;
    document.getElementById(`score${playerNum}`).textContent = player.score;
    document.getElementById(`level${playerNum}`).textContent = player.level;
    document.getElementById(`lines${playerNum}`).textContent = player.lines;
}

// 游戏循环
function gameLoop(playerKey) {
    const player = players[playerKey];
    if (player.gameOver || gamePaused) return;
    
    if (!player.currentPiece.move(0, 1)) {
        lockPiece(playerKey);
    }
    
    drawBoard(playerKey);
}

// 选择模式
singleModeBtn.addEventListener('click', () => {
    gameMode = 'single';
    player2Section.classList.add('hidden');
    modeSelector.classList.add('hidden');
    difficultySelector.classList.remove('hidden');
});

doubleModeBtn.addEventListener('click', () => {
    gameMode = 'double';
    player2Section.classList.remove('hidden');
    modeSelector.classList.add('hidden');
    difficultySelector.classList.remove('hidden');
});

// 返回模式选择
backToDifficultyBtn.addEventListener('click', () => {
    difficultySelector.classList.add('hidden');
    modeSelector.classList.remove('hidden');
});

// 选择难度
document.querySelectorAll('.difficulty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        gameDifficulty = btn.dataset.difficulty;
        
        // 保存玩家名称
        playerName = playerNameInput.value.trim() || '匿名玩家';
        localStorage.setItem('tetris_player_name', playerName);
        
        difficultySelector.classList.add('hidden');
        gameContainer.classList.remove('hidden');
    });
});

// 开始游戏
function startGame() {
    initPlayer('player1');
    if (gameMode === 'double') {
        initPlayer('player2');
    }
    
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    
    // 同时更新移动端按钮状态
    const startBtnMobile = document.getElementById('startBtnMobile');
    const pauseBtnMobile = document.getElementById('pauseBtnMobile');
    if (startBtnMobile) startBtnMobile.disabled = true;
    if (pauseBtnMobile) pauseBtnMobile.disabled = false;
    
    gamePaused = false;
    
    // 记录游戏开始时间
    gameStartTime = Date.now();
    
    const speed1 = getGameSpeed(players.player1.difficulty, players.player1.level);
    players.player1.gameLoop = setInterval(() => gameLoop('player1'), speed1);
    
    if (gameMode === 'double') {
        const speed2 = getGameSpeed(players.player2.difficulty, players.player2.level);
        players.player2.gameLoop = setInterval(() => gameLoop('player2'), speed2);
    }
}

// 暂停/继续
function togglePause() {
    gamePaused = !gamePaused;
    
    const pauseBtnMobile = document.getElementById('pauseBtnMobile');
    
    if (gamePaused) {
        clearInterval(players.player1.gameLoop);
        if (gameMode === 'double') {
            clearInterval(players.player2.gameLoop);
        }
        pauseBtn.textContent = '继续';
        if (pauseBtnMobile) pauseBtnMobile.textContent = '继续';
    } else {
        const speed1 = getGameSpeed(players.player1.difficulty, players.player1.level);
        players.player1.gameLoop = setInterval(() => gameLoop('player1'), speed1);
        
        if (gameMode === 'double') {
            const speed2 = getGameSpeed(players.player2.difficulty, players.player2.level);
            players.player2.gameLoop = setInterval(() => gameLoop('player2'), speed2);
        }
        pauseBtn.textContent = '暂停';
        if (pauseBtnMobile) pauseBtnMobile.textContent = '暂停';
    }
}

// 玩家游戏结束
function endPlayerGame(playerKey) {
    const player = players[playerKey];
    player.gameOver = true;
    clearInterval(player.gameLoop);
    
    if (gameMode === 'single' || (players.player1.gameOver && players.player2.gameOver)) {
        showGameOver();
    }
}

// 显示游戏结束
function showGameOver() {
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    
    // 同时更新移动端按钮状态
    const startBtnMobile = document.getElementById('startBtnMobile');
    const pauseBtnMobile = document.getElementById('pauseBtnMobile');
    if (startBtnMobile) startBtnMobile.disabled = false;
    if (pauseBtnMobile) {
        pauseBtnMobile.disabled = true;
        pauseBtnMobile.textContent = '暂停';
    }
    pauseBtn.textContent = '暂停';
    
    const gameOverTitle = document.getElementById('gameOverTitle');
    const gameOverContent = document.getElementById('gameOverContent');
    const rankingInfo = document.getElementById('rankingInfo');
    
    if (gameMode === 'single') {
        const p1 = players.player1;
        
        // 计算游戏时长（秒）
        const duration = Math.floor((Date.now() - gameStartTime) / 1000);
        const durationText = leaderboard.formatDuration(duration);
        
        gameOverTitle.textContent = '游戏结束';
        gameOverContent.innerHTML = `
            <p style="font-size: 1.1rem; color: #667eea; margin-bottom: 15px;">👤 ${playerName}</p>
            <p>最终得分: <span style="color: #764ba2; font-weight: bold; font-size: 1.5rem;">${p1.score}</span></p>
            <p style="margin-top: 10px; color: #666;">等级: ${p1.level} | 消除行数: ${p1.lines}</p>
            <p style="margin-top: 5px; color: #666;">游戏时长: ${durationText}</p>
        `;
        
        // 添加到排行榜并显示排名
        const rank = leaderboard.addRecord(p1.difficulty, p1.score, p1.level, p1.lines, playerName, duration);
        const totalRecords = leaderboard.getLeaderboard(p1.difficulty).length;
        
        document.getElementById('currentRank').textContent = `#${rank}`;
        document.getElementById('rankMessage').textContent = leaderboard.getRankMessage(rank, totalRecords);
        rankingInfo.classList.remove('hidden');
        
    } else {
        const p1Score = players.player1.score;
        const p2Score = players.player2.score;
        let winner = '';
        
        if (p1Score > p2Score) {
            winner = '玩家1 获胜！🎉';
        } else if (p2Score > p1Score) {
            winner = '玩家2 获胜！🎉';
        } else {
            winner = '平局！🤝';
        }
        
        gameOverTitle.textContent = '对战结束';
        gameOverContent.innerHTML = `
            <div class="winner">${winner}</div>
            <div class="player-result">
                <span class="player-name">玩家1</span>
                <span class="player-score">${p1Score} 分</span>
            </div>
            <div class="player-result">
                <span class="player-name">玩家2</span>
                <span class="player-score">${p2Score} 分</span>
            </div>
        `;
        
        // 双人模式不显示排名
        rankingInfo.classList.add('hidden');
    }
    
    gameOverDiv.classList.remove('hidden');
}

// 显示排行榜
function showLeaderboard(highlightDifficulty = null) {
    leaderboardDiv.classList.remove('hidden');
    
    // 设置默认选中的标签（优先显示综合榜）
    const defaultTab = 'all';
    
    // 更新标签状态
    document.querySelectorAll('.tab-btn').forEach(btn => {
        if (btn.dataset.tab === defaultTab) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // 显示综合排行榜
    updateLeaderboardContent(defaultTab);
}

// 更新排行榜内容
function updateLeaderboardContent(difficulty) {
    const content = document.getElementById('leaderboardContent');
    const records = leaderboard.getLeaderboard(difficulty);
    
    if (records.length === 0) {
        content.innerHTML = `
            <div class="empty-leaderboard">
                <div class="empty-leaderboard-icon">📊</div>
                <p>暂无记录</p>
                <p style="font-size: 0.9rem; margin-top: 10px;">开始游戏创造你的第一个记录吧！</p>
            </div>
        `;
        return;
    }
    
    let html = '<ul class="leaderboard-list">';
    
    records.forEach((record, index) => {
        const rank = index + 1;
        let rankClass = '';
        let rankIcon = '';
        
        if (rank === 1) {
            rankClass = 'top1';
            rankIcon = '🥇';
        } else if (rank === 2) {
            rankClass = 'top2';
            rankIcon = '🥈';
        } else if (rank === 3) {
            rankClass = 'top3';
            rankIcon = '🥉';
        }
        
        const date = new Date(record.date);
        const dateStr = date.toLocaleDateString('zh-CN') + ' ' + date.toLocaleTimeString('zh-CN', {hour: '2-digit', minute: '2-digit'});
        const durationText = leaderboard.formatDuration(record.duration);
        
        // 难度徽章（仅在综合榜显示）
        const difficultyBadge = difficulty === 'all' 
            ? `<span class="badge difficulty-${record.difficulty}">${DIFFICULTY_SETTINGS[record.difficulty].name}</span>` 
            : '';
        
        html += `
            <li class="leaderboard-item">
                <div class="rank-number ${rankClass}">${rankIcon || rank}</div>
                <div class="leaderboard-info">
                    <div class="leaderboard-player">${record.playerName}</div>
                    <div class="leaderboard-score">${record.score.toLocaleString()} 分</div>
                    <div class="leaderboard-details">
                        ${difficultyBadge}
                        <span>等级 ${record.level}</span>
                        <span>${record.lines} 行</span>
                        <span>⏱️ ${durationText}</span>
                    </div>
                    <div class="leaderboard-date">${dateStr}</div>
                </div>
            </li>
        `;
    });
    
    html += '</ul>';
    content.innerHTML = html;
}

// 隐藏排行榜
function hideLeaderboard() {
    leaderboardDiv.classList.add('hidden');
}

// 返回主菜单
function backToMenu() {
    clearInterval(players.player1.gameLoop);
    clearInterval(players.player2.gameLoop);
    gameContainer.classList.add('hidden');
    difficultySelector.classList.add('hidden');
    modeSelector.classList.remove('hidden');
    gameOverDiv.classList.add('hidden');
    startBtn.disabled = false;
    pauseBtn.disabled = true;
}

// 重新开始
function restart() {
    clearInterval(players.player1.gameLoop);
    clearInterval(players.player2.gameLoop);
    gameOverDiv.classList.add('hidden');
    startGame();
}

// 键盘控制
document.addEventListener('keydown', (e) => {
    if (gamePaused) return;
    
    const p1 = players.player1;
    const p2 = players.player2;
    
    // 玩家1控制 (WASD + Shift)
    if (!p1.gameOver && p1.currentPiece) {
        switch (e.key.toLowerCase()) {
            case 'a':
                e.preventDefault();
                p1.currentPiece.move(-1, 0);
                drawBoard('player1');
                break;
            case 'd':
                e.preventDefault();
                p1.currentPiece.move(1, 0);
                drawBoard('player1');
                break;
            case 's':
                e.preventDefault();
                if (p1.currentPiece.move(0, 1)) {
                    p1.score += 1;
                    updateUI('player1');
                }
                drawBoard('player1');
                break;
            case 'w':
                e.preventDefault();
                p1.currentPiece.rotate();
                drawBoard('player1');
                break;
            case 'shift':
                e.preventDefault();
                while (p1.currentPiece.move(0, 1)) {
                    p1.score += 2;
                }
                lockPiece('player1');
                updateUI('player1');
                drawBoard('player1');
                break;
        }
    }
    
    // 玩家2控制 (方向键 + 空格)
    if (gameMode === 'double' && !p2.gameOver && p2.currentPiece) {
        switch (e.key) {
            case 'ArrowLeft':
                e.preventDefault();
                p2.currentPiece.move(-1, 0);
                drawBoard('player2');
                break;
            case 'ArrowRight':
                e.preventDefault();
                p2.currentPiece.move(1, 0);
                drawBoard('player2');
                break;
            case 'ArrowDown':
                e.preventDefault();
                if (p2.currentPiece.move(0, 1)) {
                    p2.score += 1;
                    updateUI('player2');
                }
                drawBoard('player2');
                break;
            case 'ArrowUp':
                e.preventDefault();
                p2.currentPiece.rotate();
                drawBoard('player2');
                break;
            case ' ':
                e.preventDefault();
                while (p2.currentPiece.move(0, 1)) {
                    p2.score += 2;
                }
                lockPiece('player2');
                updateUI('player2');
                drawBoard('player2');
                break;
        }
    }
    
    // 单人模式也支持方向键
    if (gameMode === 'single' && !p1.gameOver && p1.currentPiece) {
        switch (e.key) {
            case 'ArrowLeft':
                e.preventDefault();
                p1.currentPiece.move(-1, 0);
                drawBoard('player1');
                break;
            case 'ArrowRight':
                e.preventDefault();
                p1.currentPiece.move(1, 0);
                drawBoard('player1');
                break;
            case 'ArrowDown':
                e.preventDefault();
                if (p1.currentPiece.move(0, 1)) {
                    p1.score += 1;
                    updateUI('player1');
                }
                drawBoard('player1');
                break;
            case 'ArrowUp':
                e.preventDefault();
                p1.currentPiece.rotate();
                drawBoard('player1');
                break;
            case ' ':
                if (e.key === ' ' && gameMode === 'single') {
                    e.preventDefault();
                    while (p1.currentPiece.move(0, 1)) {
                        p1.score += 2;
                    }
                    lockPiece('player1');
                    updateUI('player1');
                    drawBoard('player1');
                }
                break;
        }
    }
});

// 按钮事件
startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);
backBtn.addEventListener('click', backToMenu);
restartBtn.addEventListener('click', restart);
backToMenuBtn.addEventListener('click', backToMenu);

// 移动端按钮事件绑定
const startBtnMobile = document.getElementById('startBtnMobile');
const pauseBtnMobile = document.getElementById('pauseBtnMobile');
const backBtnMobile = document.getElementById('backBtnMobile');
const leaderboardMenuBtnMobile = document.getElementById('leaderboardMenuBtnMobile');

if (startBtnMobile) {
    startBtnMobile.addEventListener('click', startGame);
}
if (pauseBtnMobile) {
    pauseBtnMobile.addEventListener('click', togglePause);
}
if (backBtnMobile) {
    backBtnMobile.addEventListener('click', backToMenu);
}
if (leaderboardMenuBtnMobile) {
    leaderboardMenuBtnMobile.addEventListener('click', () => showLeaderboard());
}

// 排行榜相关事件
leaderboardMenuBtn.addEventListener('click', () => showLeaderboard());
viewLeaderboardBtn.addEventListener('click', () => {
    showLeaderboard();
});
closeLeaderboardBtn.addEventListener('click', hideLeaderboard);

// 难度标签切换
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const difficulty = btn.dataset.tab;
        
        // 更新活动状态
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        // 更新内容
        updateLeaderboardContent(difficulty);
    });
});

// 清空排行榜
clearLeaderboardBtn.addEventListener('click', () => {
    if (confirm('确定要清空所有排行榜记录吗？此操作无法撤销！')) {
        leaderboard.clear();
        const activeDifficulty = document.querySelector('.tab-btn.active').dataset.tab;
        updateLeaderboardContent(activeDifficulty);
    }
});

// 触屏按钮控制
function handleTouchControl(action, playerNum) {
    if (gamePaused) return;
    
    const playerKey = playerNum === '1' ? 'player1' : 'player2';
    const player = players[playerKey];
    
    if (player.gameOver || !player.currentPiece) return;
    
    switch (action) {
        case 'left':
            player.currentPiece.move(-1, 0);
            drawBoard(playerKey);
            break;
        case 'right':
            player.currentPiece.move(1, 0);
            drawBoard(playerKey);
            break;
        case 'down':
            if (player.currentPiece.move(0, 1)) {
                player.score += 1;
                updateUI(playerKey);
            }
            drawBoard(playerKey);
            break;
        case 'rotate':
            player.currentPiece.rotate();
            drawBoard(playerKey);
            break;
        case 'drop':
            while (player.currentPiece.move(0, 1)) {
                player.score += 2;
            }
            lockPiece(playerKey);
            updateUI(playerKey);
            drawBoard(playerKey);
            break;
    }
}

// 绑定触屏按钮事件
document.querySelectorAll('.touch-btn').forEach(btn => {
    // 使用 touchstart 事件以获得更好的移动端响应
    btn.addEventListener('touchstart', (e) => {
        e.preventDefault(); // 防止触发点击事件
        const action = btn.dataset.action;
        const player = btn.dataset.player;
        handleTouchControl(action, player);
    });
    
    // 也保留 click 事件以支持桌面端测试
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        const action = btn.dataset.action;
        const player = btn.dataset.player;
        handleTouchControl(action, player);
    });
});
