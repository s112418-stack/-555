if (!window.gameInitialized) {
    window.gameInitialized = true;

    // 1. 遊戲設定
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    // 物理常數
    const gravity = 0.6;

    // 2. 場景元素
    const bridge = { x: 0, y: 450, width: canvas.width, height: 16, color: '#8B0000' }; 
    const water = { x: 0, y: bridge.y + bridge.height, width: canvas.width, height: canvas.height - (bridge.y + bridge.height), color: '#00008B' };

    // 3. 玩家物件
    const player = {
        x: 100, y: 200, width: 32, height: 48, color: 'cyan',
        speed: 5, dx: 0, dy: 0, onGround: false, direction: 'right',
        health: 10 
    };

    // 4. 資料陣列
    const bullets = [];
    const platforms = [
        { x: 0, y: 300, width: canvas.width, height: 16, color: '#696969' }, 
        { x: 0, y: 150, width: canvas.width, height: 16, color: '#696969' }  
    ];
    const monsters = [];

    // 遊戲狀態
    let score = 0; 
    let canShoot = true; 
    let isGameOver = false; 
    let level = 1;
    let monsterSpawnInterval = 3000;
    let monsterSpawner;

    // 5. 音效設定 (請將 'path/to/sound.mp3' 替換為您的音效檔案路徑)
    const shootSound = new Audio('./assets/shoot.wav'); 
    const hitSound = new Audio('./assets/hit.wav');     
    const playerHitSound = new Audio('./assets/player_hit.wav'); 
    const gameOverSound = new Audio('./assets/game_over.wav'); 
    const bgm = new Audio('./assets/bgm.mp3');           
    bgm.loop = true; 
    bgm.volume = 0.5; 

    // 6. 圖片資產 (請將 'path/to/image.png' 替換為您的圖片檔案路徑)
    const playerImage = new Image(); playerImage.src = './assets/player.png';
    const bulletImage = new Image(); bulletImage.src = './assets/bullet.png';
    const monsterImage = new Image(); monsterImage.src = './assets/monster.png';
    const platformImage = new Image(); platformImage.src = './assets/platform.png'; 
    const backgroundImage = new Image(); backgroundImage.src = './assets/prison_background.png'; 

    // 7. 按鍵追蹤
    const keysPressed = {};
    window.addEventListener('keydown', (e) => { 
        const key = e.key.toLowerCase();
        keysPressed[key] = true; 
        if (key === 'z' && canShoot && !isGameOver) { 
            shoot();
            canShoot = false; 
        }
        // 遊戲結束時按下 R 鍵重新開始
        if (key === 'r' && isGameOver) {
            resetGame();
        }
    });
    window.addEventListener('keyup', (e) => { 
        const key = e.key.toLowerCase();
        keysPressed[key] = false; 
        if (key === 'z') {
            canShoot = true; 
        }
    });

    // 8. 射擊函式
    function shoot() {
        const bullet = {
            x: player.x + (player.direction === 'right' ? player.width : 0),
            y: player.y + player.height / 2 - 4, 
            width: 16, height: 8, color: 'yellow', speed: 10, direction: player.direction 
        };
        bullets.push(bullet);
        shootSound.play(); 
    }

    // 9. 怪物生成函式
    function spawnMonster() {
        const monsterHeight = 32; 
        const monsterWidth = 32;  
        const floorYPositions = [
            bridge.y - monsterHeight, 
            platforms[0].y - monsterHeight, 
            platforms[1].y - monsterHeight  
        ];
        const randomFloorY = floorYPositions[Math.floor(Math.random() * floorYPositions.length)];
        const initialDirection = Math.random() < 0.5 ? 'left' : 'right'; 

        const monster = {
            x: canvas.width, 
            y: randomFloorY, 
            width: monsterWidth, height: monsterHeight, color: 'red', speed: 2 * level, health: 1,
            dy: 0, onGround: false, direction: initialDirection, groundObject: null, frame: 0
        };
        monsters.push(monster);
    }

    function startSpawningMonsters() {
        monsterSpawner = setInterval(spawnMonster, monsterSpawnInterval);
    }

    function stopSpawningMonsters() {
        clearInterval(monsterSpawner);
    }

    function setLevel(newLevel) {
        level = newLevel;
        if (level === 1) {
            monsterSpawnInterval = 800; // 1 monster per 0.8 seconds
        } else if (level === 2) {
            monsterSpawnInterval = 1000; // 1 monster per 1.0 seconds
        }
        stopSpawningMonsters();
        startSpawningMonsters();
    }

    // 10. 重置遊戲函式
    function resetGame() {
        player.x = 100;
        player.y = 200;
        player.health = 10;
        score = 0;
        bullets.length = 0; // 清空子彈
        monsters.length = 0; // 清空怪物
        isGameOver = false;
        canShoot = true;
        setLevel(1);
        startSpawningMonsters(); // Start spawning monsters after setting the level
        // bgm.currentTime = 0; // 重置背景音樂時間
        // bgm.play(); // 重新播放背景音樂
    }

    // 11. 邏輯更新函式
    function update() {
        if (isGameOver) return; 

        if (score >= 200 && level === 1) {
            setLevel(2);
        }

        if (score >= 1000) {
            isGameOver = true;
            gameOverSound.play();
        }

        if (keysPressed['a'] || keysPressed['arrowleft']) { player.x -= player.speed; player.direction = 'left'; }
        if (keysPressed['d'] || keysPressed['arrowright']) { player.x += player.speed; player.direction = 'right'; }
        if ((keysPressed['w'] || keysPressed['arrowup'] || keysPressed[' ']) && player.onGround) {
            player.dy = -14; player.onGround = false;
        }
        
        // 向下穿透平台
        if ((keysPressed['s'] || keysPressed['arrowdown']) && player.onGround) {
            player.onGround = false; 
            player.dy = 1; 
            
            let droppedFromPlatform = false;
            for (const platform of platforms) {
                if (player.y + player.height >= platform.y - 2 && player.y + player.height <= platform.y + 2 && 
                    player.x + player.width > platform.x && player.x < platform.x + platform.width) {
                    player.y = platform.y + platform.height + 1; 
                    droppedFromPlatform = true;
                    break; 
                }
            }
        }

        player.onGround = false;
        player.dy += gravity;
        player.y += player.dy;

        if (player.dy > 0 && player.y + player.height >= bridge.y && player.y + player.height <= bridge.y + 20) { if(player.x + player.width > bridge.x && player.x < bridge.x + bridge.width){ player.y = bridge.y - player.height; player.dy = 0; player.onGround = true; } }
        platforms.forEach(platform => { if (player.dy > 0 && player.y + player.height >= platform.y && player.y + player.height <= platform.y + platform.height && player.x + player.width > platform.x && player.x < platform.x + platform.width) { player.y = platform.y - player.height; player.dy = 0; player.onGround = true; } });
        
        if (player.x < 0) player.x = 0;
        if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;

        for (let i = bullets.length - 1; i >= 0; i--) {
            const bullet = bullets[i];
            if (bullet.direction === 'right') { bullet.x += bullet.speed; } else { bullet.x -= bullet.speed; }

            for (let j = monsters.length - 1; j >= 0; j--) {
                const monster = monsters[j];
                if (bullet.x < monster.x + monster.width &&
                    bullet.x + bullet.width > monster.x &&
                    bullet.y < monster.y + monster.height &&
                    bullet.y + bullet.height > monster.y) {
                    
                    monster.health--;
                    bullets.splice(i, 1); 
                    if (monster.health <= 0) {
                        monsters.splice(j, 1); 
                        score += 10; 
                        hitSound.play(); 
                    }
                    break; 
                }
            }

            if (bullet.x > canvas.width || bullet.x < 0) {
                bullets.splice(i, 1);
            }
        }

        for (let i = monsters.length - 1; i >= 0; i--) {
            const monster = monsters[i];
            
            // 怪物重力
            monster.onGround = false;
            monster.groundObject = null; 
            monster.dy += gravity;
            monster.y += monster.dy;

            // 怪物與橋的碰撞
            if (monster.dy > 0 && monster.y + monster.height >= bridge.y && monster.y + monster.height <= bridge.y + 20) {
                if(monster.x + monster.width > bridge.x && monster.x < bridge.x + bridge.width){
                    monster.y = bridge.y - monster.height;
                    monster.dy = 0;
                    monster.onGround = true;
                    monster.groundObject = bridge; 
                }
            }

            // 怪物與平台的碰撞
            platforms.forEach(platform => {
                if (monster.dy > 0 && monster.y + monster.height >= platform.y && monster.y + monster.height <= platform.y + platform.height && monster.x + monster.width > platform.x && monster.x < platform.x + platform.width) {
                    monster.y = platform.y - monster.height;
                    monster.dy = 0;
                    monster.onGround = true;
                    monster.groundObject = platform; 
                }
            });

            // 怪物邊緣轉向邏輯
            if (monster.onGround && monster.groundObject) {
                if (monster.direction === 'left') {
                    if (monster.x - monster.speed < monster.groundObject.x) {
                        monster.direction = 'right';
                    }
                } else { 
                    if (monster.x + monster.width + monster.speed > monster.groundObject.x + monster.groundObject.width) {
                        monster.direction = 'left';
                    }
                }
            }

            // 應用怪物移動方向
            if (monster.direction === 'left') {
                monster.x -= monster.speed;
            } else {
                monster.x += monster.speed;
            }
            monster.frame++;

            // 玩家與怪物碰撞偵測
            if (player.x < monster.x + monster.width &&
                player.x + player.width > monster.x &&
                player.y < monster.y + monster.height &&
                player.y + player.height > monster.y) {
                
                player.health--; 
                playerHitSound.play(); 
                monsters.splice(i, 1); 
                if (player.health <= 0) {
                    isGameOver = true; 
                    gameOverSound.play(); 
                    // bgm.pause(); // 停止背景音樂
                }
            }

            // 移除飛出畫面的怪物或掉入水中的怪物
            if (monster.x + monster.width < 0 || monster.y > canvas.height) {
                monsters.splice(i, 1);
            }
        }
    }

    // 12. 繪圖函式
    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // 繪製背景圖片
        if (backgroundImage.complete && backgroundImage.naturalHeight !== 0) {
            ctx.drawImage(backgroundImage, 0, 0, canvas.width, canvas.height);
        } else {
            // 如果背景圖片未載入，則繪製監獄背景 (Fallback)
            ctx.fillStyle = '#333'; // 深灰色背景
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // 繪製垂直的監獄欄杆
            ctx.fillStyle = '#888'; // 灰色欄杆
            const barWidth = 10;
            const barSpacing = 50;
            for (let x = 0; x < canvas.width; x += barSpacing) {
                ctx.fillRect(x, 0, barWidth, canvas.height);
            }
        }

        // 繪製水
        ctx.fillStyle = water.color; ctx.fillRect(water.x, water.y, water.width, water.height);
        
        // 繪製橋
        if (platformImage.complete && platformImage.naturalHeight !== 0) {
            ctx.drawImage(platformImage, bridge.x, bridge.y, bridge.width, bridge.height);
        } else {
            ctx.fillStyle = bridge.color; ctx.fillRect(bridge.x, bridge.y, bridge.width, bridge.height);
        }

        // 繪製平台
        platforms.forEach(platform => {
            if (platformImage.complete && platformImage.naturalHeight !== 0) {
                // 為了簡單，這裡直接拉伸圖片。如果需要平鋪，邏輯會更複雜。
                ctx.drawImage(platformImage, platform.x, platform.y, platform.width, platform.height);
            } else {
                ctx.fillStyle = platform.color; ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
            }
        });
        
        if (!isGameOver) {
            // 繪製玩家
            if (playerImage.complete && playerImage.naturalHeight !== 0) {
                // 考慮玩家方向翻轉
                ctx.save();
                if (player.direction === 'left') {
                    ctx.translate(player.x + player.width, player.y);
                    ctx.scale(-1, 1);
                    ctx.drawImage(playerImage, 0, 0, player.width, player.height);
                } else {
                    ctx.drawImage(playerImage, player.x, player.y, player.width, player.height);
                }
                ctx.restore();
            } else {
                // 繪製更精細的人形 (Fallback)
                const headSize = player.width / 3;
                const bodyWidth = player.width / 2;
                const bodyHeight = player.height / 2;
                const legHeight = player.height / 2 - headSize / 2;
                const armWidth = bodyWidth / 2;
                const armHeight = bodyHeight;

                ctx.fillStyle = '#00FFFF'; // 青色

                // 頭部
                ctx.fillRect(player.x + (player.width - headSize) / 2, player.y, headSize, headSize);

                // 身體
                ctx.fillRect(player.x + (player.width - bodyWidth) / 2, player.y + headSize, bodyWidth, bodyHeight);

                // 腿
                ctx.fillRect(player.x + (player.width - bodyWidth) / 2, player.y + headSize + bodyHeight, bodyWidth / 2 - 1, legHeight);
                ctx.fillRect(player.x + player.width / 2 + 1, player.y + headSize + bodyHeight, bodyWidth / 2 - 1, legHeight);

                // 繪製槍械和手臂
                ctx.fillStyle = '#A9A9A9'; // 槍的顏色
                if (player.direction === 'right') {
                    // 手臂
                    ctx.fillStyle = '#00FFFF';
                    ctx.fillRect(player.x + player.width / 2, player.y + headSize + bodyHeight / 4, armWidth, armHeight / 2);
                    // 槍身
                    ctx.fillStyle = '#A9A9A9';
                    ctx.fillRect(player.x + player.width - 4, player.y + player.height / 2 - 4, 12, 8);
                    // 槍管
                    ctx.fillRect(player.x + player.width + 8, player.y + player.height / 2 - 2, 8, 4);
                } else {
                    // 手臂
                    ctx.fillStyle = '#00FFFF';
                    ctx.fillRect(player.x + bodyWidth / 2, player.y + headSize + bodyHeight / 4, armWidth, armHeight / 2);
                    // 槍身
                    ctx.fillStyle = '#A9A9A9';
                    ctx.fillRect(player.x - 8, player.y + player.height / 2 - 4, 12, 8);
                    // 槍管
                    ctx.fillRect(player.x - 16, player.y + player.height / 2 - 2, 8, 4);
                }
            }
            
            // 繪製子彈
            if (bulletImage.complete && bulletImage.naturalHeight !== 0) {
                bullets.forEach(bullet => {
                    ctx.drawImage(bulletImage, bullet.x, bullet.y, bullet.width, bullet.height);
                });
            } else {
                ctx.fillStyle = 'yellow';
                bullets.forEach(bullet => {
                    ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
                });
            }

            // 繪製怪物
            if (monsterImage.complete && monsterImage.naturalHeight !== 0) {
                monsters.forEach(monster => {
                    // 考慮怪物方向翻轉
                    ctx.save();
                    if (monster.direction === 'left') {
                        ctx.translate(monster.x + monster.width, monster.y);
                        ctx.scale(-1, 1);
                        ctx.drawImage(monsterImage, 0, 0, monster.width, monster.height);
                    } else {
                        ctx.drawImage(monsterImage, monster.x, monster.y, monster.width, monster.height);
                    }
                    ctx.restore();
                });
            } else {
                // 繪製人形怪物 (Fallback)
                monsters.forEach(monster => {
                    ctx.save();
                    if (monster.direction === 'left') {
                        ctx.translate(monster.x + monster.width, monster.y);
                        ctx.scale(-1, 1);
                        ctx.translate(-monster.x, -monster.y);
                    }

                    const headSize = monster.width / 3;
                    const bodyWidth = monster.width / 2;
                    const bodyHeight = monster.height / 2;
                    const legHeight = monster.height / 2 - headSize / 2;
                    const armWidth = bodyWidth / 2;
                    const armHeight = bodyHeight;

                    const bobbing = Math.sin(monster.frame * 0.2) * 2;
                    const limbMovement = Math.sin(monster.frame * 0.4) * armWidth / 2;

                    ctx.fillStyle = 'red'; // 怪物顏色

                    // 頭部
                    ctx.fillRect(monster.x + (monster.width - headSize) / 2, monster.y + bobbing, headSize, headSize);

                    // 身體
                    ctx.fillRect(monster.x + (monster.width - bodyWidth) / 2, monster.y + headSize + bobbing, bodyWidth, bodyHeight);

                    // 腿
                    ctx.fillRect(monster.x + (monster.width - bodyWidth) / 2, monster.y + headSize + bodyHeight + bobbing, bodyWidth / 2 - 1, legHeight - limbMovement);
                    ctx.fillRect(monster.x + monster.width / 2 + 1, monster.y + headSize + bodyHeight + bobbing, bodyWidth / 2 - 1, legHeight + limbMovement);

                    // 手臂
                    ctx.fillRect(monster.x + (monster.width - bodyWidth) / 2 - armWidth, monster.y + headSize + bodyHeight / 4 + bobbing + limbMovement, armWidth, armHeight / 2);
                    // 左手
                    ctx.fillRect(monster.x + (monster.width - bodyWidth) / 2 - armWidth - armWidth / 2, monster.y + headSize + bodyHeight / 4 + bobbing + limbMovement + armHeight / 2 - armWidth / 2, armWidth / 2, armWidth / 2);
                    ctx.fillRect(monster.x + bodyWidth / 2 + (monster.width - bodyWidth) / 2, monster.y + headSize + bodyHeight / 4 + bobbing - limbMovement, armWidth, armHeight / 2);
                    // 右手
                    ctx.fillRect(monster.x + bodyWidth / 2 + (monster.width - bodyWidth) / 2 + armWidth, monster.y + headSize + bodyHeight / 4 + bobbing - limbMovement + armHeight / 2 - armWidth / 2, armWidth / 2, armWidth / 2);

                    ctx.restore();
                });
            }

            // 繪製分數
            ctx.fillStyle = 'white';
            ctx.font = '24px Arial';
            ctx.fillText(`Score: ${score}`, 10, 30);

            // 繪製生命值 (愛心圖案)
            const heartSize = 20;
            const heartSpacing = 5;
            const startX = 10;
            const startY = 60;

            for (let i = 0; i < player.health; i++) {
                ctx.fillStyle = 'red';
                ctx.beginPath();
                ctx.moveTo(startX + i * (heartSize + heartSpacing) + heartSize / 2, startY);
                ctx.bezierCurveTo(
                    startX + i * (heartSize + heartSpacing) + heartSize / 2,
                    startY - heartSize / 2,
                    startX + i * (heartSize + heartSpacing) + heartSize,
                    startY - heartSize / 2,
                    startX + i * (heartSize + heartSpacing) + heartSize,
                    startY
                );
                ctx.bezierCurveTo(
                    startX + i * (heartSize + heartSpacing) + heartSize,
                    startY + heartSize / 2,
                    startX + i * (heartSize + heartSpacing) + heartSize / 2,
                    startY + heartSize,
                    startX + i * (heartSize + heartSpacing) + heartSize / 2,
                    startY + heartSize
                );
                ctx.bezierCurveTo(
                    startX + i * (heartSize + heartSpacing) + heartSize / 2,
                    startY + heartSize,
                    startX + i * (heartSize + heartSpacing),
                    startY + heartSize / 2,
                    startX + i * (heartSize + heartSpacing),
                    startY
                );
                ctx.bezierCurveTo(
                    startX + i * (heartSize + heartSpacing),
                    startY - heartSize / 2,
                    startX + i * (heartSize + heartSpacing) + heartSize / 2,
                    startY - heartSize / 2,
                    startX + i * (heartSize + heartSpacing) + heartSize / 2,
                    startY
                );
                ctx.closePath();
                ctx.fill();
            }
        } else {
            // 遊戲結束畫面
            ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'; 
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.fillStyle = 'white';
            ctx.font = '48px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 50);
            ctx.font = '30px Arial';
            ctx.fillText(`Final Score: ${score}`, canvas.width / 2, canvas.height / 2 + 20);
            ctx.fillText('Press R to Restart', canvas.width / 2, canvas.height / 2 + 80); // 新增重啟提示
            ctx.textAlign = 'left'; 
        }
    }

    // 12. 遊戲主迴圈
    function gameLoop() {
        update();
        draw();
        requestAnimationFrame(gameLoop);
    }

    // 13. 啟動遊戲
    // bgm.play(); // 暫停背景音樂播放
    resetGame(); // Initialize game state and start monster spawning
    gameLoop();
}