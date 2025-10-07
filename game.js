/**
 * PARKOUR MASTER - FPV Endless Runner
 * A minimal but production-quality endless runner game
 * Built with Phaser 3 and Three.js (textures only)
 */

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  // Game dimensions
  width: 1280,
  height: 720,
  
  // Physics
  gravity: 2000,
  jumpVelocity: -700,
  
  // Movement
  baseSpeed: 400,
  minSpeed: 200,
  maxSpeed: 800,
  speedIncrement: 50,
  laneWidth: 180,
  laneCount: 3,
  switchSpeed: 400,
  
  // Player
  playerWidth: 40,
  playerHeight: 80,
  crouchHeight: 40,
  coyoteTime: 100, // ms grace period for jumping
  
  // Obstacles
  spawnDistance: 800,
  minSpawnInterval: 1500,
  maxSpawnInterval: 3000,
  obstacleSpeed: 400,
  
  // Buildings
  buildingSpawnChance: 0.15,
  climbSpeed: 300,
  climbMeterMax: 100,
  climbInputWindow: 200, // ms between alternating inputs
  rooftopDuration: 2000, // ms on rooftop after climb
  
  // Camera effects
  bobSpeed: 0.15,
  bobAmount: 3,
  rollAmount: 0.05,
  fovBreathMin: 0,
  fovBreathMax: 5,
  
  // Difficulty
  difficultyRamp: 0.0001, // per frame
  maxDifficulty: 2.0,
  
  // Score
  scorePerMeter: 10,
  jumpBonus: 50,
  crouchBonus: 50,
  climbBonus: 500,
  perfectClimbBonus: 1000,
  
  // Collision
  stumbleRecoveryTime: 800,
  stumblePenalty: 100,
  maxMistakes: 2,
  mistakeWindow: 3000
};

const statusEl = document.getElementById('status');

/**
 * Update on-screen debug status text.
 * @param {string} message
 */
function setStatus(message) {
  if (statusEl) {
    statusEl.textContent = message;
  }
  document.title = message;
}

// ============================================================================
// GAME INITIALIZATION (defined after classes)
// ============================================================================

let game;

// ============================================================================
// TEXTURE FACTORY (Three.js)
// ============================================================================

/**
 * Generates procedural textures using Three.js
 */
class TextureFactory {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ antialias: false });
    this.renderer.setSize(512, 512);
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  /**
   * Generate a building facade texture with windows
   */
  generateBuildingTexture(seed = Math.random()) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    
    // Base building color
    const hue = (seed * 360) % 60 + 200; // Blue to cyan range
    ctx.fillStyle = `hsl(${hue}, 20%, 25%)`;
    ctx.fillRect(0, 0, 256, 512);
    
    // Windows grid
    const windowRows = 12;
    const windowCols = 4;
    const windowW = 40;
    const windowH = 30;
    const marginX = (256 - windowCols * windowW) / (windowCols + 1);
    const marginY = (512 - windowRows * windowH) / (windowRows + 1);
    
    for (let row = 0; row < windowRows; row++) {
      for (let col = 0; col < windowCols; col++) {
        const x = marginX + col * (windowW + marginX);
        const y = marginY + row * (windowH + marginY);
        const lit = Math.random() > 0.3;
        
        ctx.fillStyle = lit ? '#ffd700' : '#1a1a2e';
        ctx.fillRect(x, y, windowW, windowH);
        
        // Window frame
        ctx.strokeStyle = '#555';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, windowW, windowH);
        
        // Silhouette in lit windows
        if (lit && Math.random() > 0.7) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
          ctx.fillRect(x + 5, y + 5, windowW - 10, windowH - 10);
        }
      }
    }
    
    return canvas;
  }

  /**
   * Generate ground texture
   */
  generateGroundTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    
    // Base asphalt
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(0, 0, 256, 256);
    
    // Lane markings
    ctx.strokeStyle = '#ffff00';
    ctx.lineWidth = 4;
    ctx.setLineDash([20, 15]);
    
    ctx.beginPath();
    ctx.moveTo(85, 0);
    ctx.lineTo(85, 256);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(170, 0);
    ctx.lineTo(170, 256);
    ctx.stroke();
    
    // Texture noise
    for (let i = 0; i < 500; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const gray = Math.floor(Math.random() * 20 + 30);
      ctx.fillStyle = `rgb(${gray}, ${gray}, ${gray})`;
      ctx.fillRect(x, y, 2, 2);
    }
    
    return canvas;
  }

  /**
   * Generate obstacle texture
   */
  generateObstacleTexture(type) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    
    if (type === 'tall') {
      // Traffic barrier
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(0, 0, 128, 128);
      
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(i * 32, 0, 16, 128);
      }
    } else if (type === 'low') {
      // Caution tape
      ctx.fillStyle = '#ffff00';
      ctx.fillRect(0, 0, 128, 128);
      
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 20px Arial';
      ctx.fillText('CAUTION', 10, 70);
    }
    
    return canvas;
  }

  /**
   * Generate ladder texture
   */
  generateLadderTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(5, 0, 10, 256);
    ctx.fillRect(49, 0, 10, 256);
    
    // Rungs
    for (let i = 0; i < 10; i++) {
      const y = i * 25 + 10;
      ctx.fillRect(5, y, 54, 8);
    }
    
    return canvas;
  }

  /**
   * Generate player sprite
   */
  generatePlayerTexture(state = 'run') {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    
    // Simple humanoid shape
    ctx.fillStyle = '#00ff88';
    
    if (state === 'run') {
      // Head
      ctx.beginPath();
      ctx.arc(32, 20, 12, 0, Math.PI * 2);
      ctx.fill();
      
      // Body
      ctx.fillRect(22, 32, 20, 40);
      
      // Arms
      ctx.fillRect(10, 32, 10, 35);
      ctx.fillRect(44, 32, 10, 35);
      
      // Legs
      ctx.fillRect(22, 72, 8, 40);
      ctx.fillRect(34, 72, 8, 40);
    } else if (state === 'crouch') {
      // Head
      ctx.beginPath();
      ctx.arc(32, 30, 12, 0, Math.PI * 2);
      ctx.fill();
      
      // Body (lower)
      ctx.fillRect(22, 42, 20, 30);
      
      // Arms
      ctx.fillRect(10, 42, 10, 25);
      ctx.fillRect(44, 42, 10, 25);
      
      // Legs (bent)
      ctx.fillRect(22, 72, 8, 20);
      ctx.fillRect(34, 72, 8, 20);
    }
    
    return canvas;
  }

  destroy() {
    this.renderer.dispose();
  }
}

// ============================================================================
// INPUT MANAGER
// ============================================================================

/**
 * Manages keyboard input with both WASD and Arrow key support
 */
class InputManager {
  constructor(scene) {
    this.scene = scene;
    this.keys = {};
    this.setupKeys();
  }

  setupKeys() {
    const input = this.scene.input.keyboard;
    
    // Movement
    this.keys.left = [
      input.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      input.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT)
    ];
    this.keys.right = [
      input.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      input.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT)
    ];
    this.keys.up = [
      input.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      input.addKey(Phaser.Input.Keyboard.KeyCodes.UP)
    ];
    this.keys.down = [
      input.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      input.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN)
    ];
    
    // Actions
    this.keys.jump = input.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keys.crouch = [
      input.addKey(Phaser.Input.Keyboard.KeyCodes.CTRL),
      input.addKey(Phaser.Input.Keyboard.KeyCodes.C)
    ];
    
    // System
    this.keys.pause = input.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.keys.mute = input.addKey(Phaser.Input.Keyboard.KeyCodes.M);
  }

  isPressed(action) {
    const keySet = this.keys[action];
    if (Array.isArray(keySet)) {
      return keySet.some(key => key.isDown);
    }
    return keySet.isDown;
  }

  justPressed(action) {
    const keySet = this.keys[action];
    if (Array.isArray(keySet)) {
      return keySet.some(key => Phaser.Input.Keyboard.JustDown(key));
    }
    return Phaser.Input.Keyboard.JustDown(keySet);
  }
}

// ============================================================================
// OBJECT POOL
// ============================================================================

/**
 * Reusable object pool to minimize memory allocation
 */
class ObjectPool {
  constructor(scene, createFn, resetFn, initialSize = 10) {
    this.scene = scene;
    this.createFn = createFn;
    this.resetFn = resetFn;
    this.available = [];
    this.inUse = [];
    
    for (let i = 0; i < initialSize; i++) {
      this.available.push(this.createFn());
    }
  }

  get() {
    let obj;
    if (this.available.length > 0) {
      obj = this.available.pop();
    } else {
      obj = this.createFn();
    }
    this.inUse.push(obj);
    return obj;
  }

  release(obj) {
    const index = this.inUse.indexOf(obj);
    if (index > -1) {
      this.inUse.splice(index, 1);
      this.resetFn(obj);
      this.available.push(obj);
    }
  }

  releaseAll() {
    while (this.inUse.length > 0) {
      this.release(this.inUse[0]);
    }
  }
}

// ============================================================================
// PLAYER STATE MACHINE
// ============================================================================

/**
 * Finite state machine for player states
 */
class PlayerStateMachine {
  constructor() {
    this.state = 'run';
    this.previousState = 'run';
    this.stateTime = 0;
  }

  setState(newState) {
    if (this.state !== newState) {
      this.previousState = this.state;
      this.state = newState;
      this.stateTime = 0;
    }
  }

  update(delta) {
    this.stateTime += delta;
  }

  is(state) {
    return this.state === state;
  }

  isAny(...states) {
    return states.includes(this.state);
  }
}

// ============================================================================
// BOOT SCENE
// ============================================================================

/**
 * Loads all assets and generates procedural textures
 */
class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    setStatus('BootScene: preload start');
    // Loading text
    const loadingText = this.add.text(
      CONFIG.width / 2,
      CONFIG.height / 2,
      'GENERATING TEXTURES...',
      {
        fontSize: '32px',
        fill: '#00ff88',
        fontFamily: 'Courier New'
      }
    ).setOrigin(0.5);

    // Generate textures
    const factory = new TextureFactory();
    
    // Buildings (multiple variations)
    for (let i = 0; i < 5; i++) {
      const canvas = factory.generateBuildingTexture(i / 5);
      this.textures.addCanvas(`building${i}`, canvas);
    }
    
    // Ground
    const groundCanvas = factory.generateGroundTexture();
    this.textures.addCanvas('ground', groundCanvas);
    
    // Obstacles
    const tallObstacle = factory.generateObstacleTexture('tall');
    this.textures.addCanvas('obstacle-tall', tallObstacle);
    
    const lowObstacle = factory.generateObstacleTexture('low');
    this.textures.addCanvas('obstacle-low', lowObstacle);
    
    // Ladder
    const ladder = factory.generateLadderTexture();
    this.textures.addCanvas('ladder', ladder);
    
    // Player
    const playerRun = factory.generatePlayerTexture('run');
    this.textures.addCanvas('player-run', playerRun);
    
    const playerCrouch = factory.generatePlayerTexture('crouch');
    this.textures.addCanvas('player-crouch', playerCrouch);
    
    factory.destroy();
    setStatus('BootScene: preload complete');
  }

  create() {
    setStatus('BootScene: create');
    this.scene.start('PlayScene');
  }
}

// ============================================================================
// PLAY SCENE
// ============================================================================

/**
 * Main gameplay scene
 */
class PlayScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PlayScene' });
  }

  create() {
    setStatus('PlayScene: create start');
    this.initializeGame();
    this.createWorld();
    this.createPlayer();
    this.createUI();
    this.createPools();
    this.setupAudio();
    
    // Start paused with instructions
    this.pauseGame(true);
    setStatus('PlayScene: create done');
  }

  initializeGame() {
    this.inputManager = new InputManager(this);
    this.stateMachine = new PlayerStateMachine();
    
    // Game state
    this.gameSpeed = CONFIG.baseSpeed;
    this.difficulty = 1.0;
    this.score = 0;
    this.distance = 0;
    this.paused = false;
    this.gameOver = false;
    this.muted = false;
    
    // Player state
    this.currentLane = 1; // 0, 1, 2
    this.targetLane = 1;
    this.lastGroundTime = 0;
    this.climbProgress = 0;
    this.climbLastInput = '';
    this.climbLastInputTime = 0;
    this.rooftopTimer = 0;
    
    // Mistake tracking
    this.mistakes = [];
    this.stumbleTimer = 0;
    
    // Camera effects
    this.bobPhase = 0;
    this.cameraRoll = 0;
    this.fovBreath = 0;
    
    // Spawning
    this.lastSpawnY = 0;
    this.nextSpawnY = -CONFIG.spawnDistance;
    this.spawnTimer = 0;
    
    // Collections
    this.obstacles = [];
    this.buildings = [];
    this.groundTiles = [];
    this.sideProps = [];
  }

  createWorld() {
    // Background gradient
    this.bg = this.add.graphics();
    this.updateBackground();
    
    // Ground tiles
    for (let i = 0; i < 6; i++) {
      const tile = this.add.tileSprite(
        CONFIG.width / 2,
        CONFIG.height + i * 256 - 512,
        CONFIG.laneCount * CONFIG.laneWidth,
        256,
        'ground'
      );
      this.groundTiles.push(tile);
    }
    
    // Side buildings (decorative)
    this.createSideBuildings();
  }

  createSideBuildings() {
    // Left side buildings
    for (let i = 0; i < 4; i++) {
      const building = this.add.image(
        -100,
        -i * 400,
        `building${i % 5}`
      ).setOrigin(1, 0).setScale(0.8);
      this.sideProps.push(building);
    }
    
    // Right side buildings
    for (let i = 0; i < 4; i++) {
      const building = this.add.image(
        CONFIG.width + 100,
        -i * 400,
        `building${(i + 2) % 5}`
      ).setOrigin(0, 0).setScale(0.8);
      this.sideProps.push(building);
    }
  }

  updateBackground() {
    const skyTop = Phaser.Display.Color.HexStringToColor('#0f0f1e');
    const skyBottom = Phaser.Display.Color.HexStringToColor('#1a1a2e');
    
    this.bg.fillGradientStyle(
      skyTop.color, skyTop.color,
      skyBottom.color, skyBottom.color,
      1
    );
    this.bg.fillRect(0, 0, CONFIG.width, CONFIG.height);
  }

  createPlayer() {
    const startX = CONFIG.width / 2;
    const startY = CONFIG.height - 150;
    
    this.player = this.physics.add.sprite(startX, startY, 'player-run');
    this.player.setCollideWorldBounds(false);
    this.player.body.setSize(CONFIG.playerWidth, CONFIG.playerHeight);
    this.player.setDepth(100);
  }

  createUI() {
    // Controls panel (top-left)
    this.controlsPanel = this.add.text(10, 10, this.getControlsText(), {
      fontSize: '14px',
      fill: '#00ff88',
      fontFamily: 'Courier New',
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      padding: { x: 10, y: 10 }
    }).setDepth(1000).setScrollFactor(0);
    
    // Score (top-right)
    this.scoreText = this.add.text(CONFIG.width - 10, 10, '', {
      fontSize: '20px',
      fill: '#ffffff',
      fontFamily: 'Courier New',
      align: 'right'
    }).setOrigin(1, 0).setDepth(1000);
    
    // Context hint (center-top)
    this.hintText = this.add.text(CONFIG.width / 2, 60, '', {
      fontSize: '32px',
      fill: '#ffff00',
      fontFamily: 'Courier New',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(1000).setAlpha(0);
    
    // Climb meter
    this.climbMeter = this.add.graphics().setDepth(1000);
    this.climbMeterBg = this.add.graphics().setDepth(999);
    
    // Overlays
    this.createPauseOverlay();
    this.createGameOverOverlay();
  }

  getControlsText() {
    return `CONTROLS:
Move Left:  A / ←
Move Right: D / →
Forward:    W / ↑
Slow Down:  S / ↓
Jump:       SPACE
Crouch:     CTRL / C
Climb:      Alternate L/R
Pause:      ENTER
Mute:       M`;
  }

  createPauseOverlay() {
    this.pauseOverlay = this.add.container(0, 0).setDepth(2000);
    
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.8);
    bg.fillRect(0, 0, CONFIG.width, CONFIG.height);
    
    const title = this.add.text(CONFIG.width / 2, CONFIG.height / 2 - 100, 
      'PARKOUR MASTER', {
      fontSize: '64px',
      fill: '#00ff88',
      fontFamily: 'Courier New',
      fontStyle: 'bold'
    }).setOrigin(0.5);
    
    const instructions = this.add.text(CONFIG.width / 2, CONFIG.height / 2, 
      'Press ENTER to start\n\nAvoid obstacles by jumping or crouching.\nClimb buildings by alternating Left/Right.', {
      fontSize: '24px',
      fill: '#ffffff',
      fontFamily: 'Courier New',
      align: 'center'
    }).setOrigin(0.5);
    
    this.pauseOverlay.add([bg, title, instructions]);
    this.pauseOverlay.setVisible(false);
  }

  createGameOverOverlay() {
    this.gameOverOverlay = this.add.container(0, 0).setDepth(2000);
    
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.9);
    bg.fillRect(0, 0, CONFIG.width, CONFIG.height);
    
    const title = this.add.text(CONFIG.width / 2, CONFIG.height / 2 - 150, 
      'GAME OVER', {
      fontSize: '64px',
      fill: '#ff6b6b',
      fontFamily: 'Courier New',
      fontStyle: 'bold'
    }).setOrigin(0.5);
    
    this.finalScoreText = this.add.text(CONFIG.width / 2, CONFIG.height / 2 - 50, 
      '', {
      fontSize: '32px',
      fill: '#ffffff',
      fontFamily: 'Courier New'
    }).setOrigin(0.5);
    
    this.bestScoreText = this.add.text(CONFIG.width / 2, CONFIG.height / 2 + 20, 
      '', {
      fontSize: '24px',
      fill: '#ffd700',
      fontFamily: 'Courier New'
    }).setOrigin(0.5);
    
    const restart = this.add.text(CONFIG.width / 2, CONFIG.height / 2 + 100, 
      'Press ENTER to restart', {
      fontSize: '24px',
      fill: '#00ff88',
      fontFamily: 'Courier New'
    }).setOrigin(0.5);
    
    this.gameOverOverlay.add([bg, title, this.finalScoreText, this.bestScoreText, restart]);
    this.gameOverOverlay.setVisible(false);
  }

  createPools() {
    // Obstacle pool
    this.obstaclePool = new ObjectPool(
      this,
      () => {
        const sprite = this.physics.add.sprite(0, 0, 'obstacle-tall');
        sprite.setVisible(false);
        sprite.body.setAllowGravity(false);
        return sprite;
      },
      (obj) => {
        obj.setVisible(false);
        obj.setActive(false);
        obj.body.setVelocity(0, 0);
      },
      15
    );
    
    // Building pool (with ladders)
    this.buildingPool = new ObjectPool(
      this,
      () => {
        const container = this.add.container(0, 0);
        const building = this.add.rectangle(0, 0, CONFIG.laneCount * CONFIG.laneWidth, 600, 0x2a2a2a);
        const leftLadder = this.add.image(-CONFIG.laneWidth * 1.5 + 20, 0, 'ladder');
        const rightLadder = this.add.image(CONFIG.laneWidth * 1.5 - 20, 0, 'ladder');
        
        container.add([building, leftLadder, rightLadder]);
        container.setData('height', 600);
        container.setVisible(false);
        return container;
      },
      (obj) => {
        obj.setVisible(false);
        obj.setActive(false);
      },
      3
    );
  }

  setupAudio() {
    // Minimal beep sounds using Web Audio API
    this.audioContext = null;
    if (window.AudioContext || window.webkitAudioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  playSound(frequency, duration = 100) {
    if (!this.audioContext || this.muted) return;
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = 'square';
    
    gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration / 1000);
    
    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + duration / 1000);
  }

  update(time, delta) {
    if (this.paused || this.gameOver) {
      this.handleSystemInput();
      return;
    }
    
    // Cap delta to prevent physics issues
    delta = Math.min(delta, 50);
    
    this.handleSystemInput();
    this.updateDifficulty(delta);
    this.updatePlayerState(delta);
    this.updatePlayerMovement(delta);
    this.updateWorld(delta);
    this.updateObstacles(delta);
    this.updateCamera(delta);
    this.updateScore(delta);
    this.checkCollisions();
    this.updateUI();
  }

  handleSystemInput() {
    // Pause
    if (this.inputManager.justPressed('pause')) {
      if (this.gameOver) {
        this.restartGame();
      } else {
        this.pauseGame(!this.paused);
      }
    }
    
    // Mute
    if (this.inputManager.justPressed('mute')) {
      this.muted = !this.muted;
    }
  }

  updateDifficulty(delta) {
    this.difficulty = Math.min(
      CONFIG.maxDifficulty,
      1.0 + this.distance * CONFIG.difficultyRamp
    );
  }

  updatePlayerState(delta) {
    this.stateMachine.update(delta);
    
    // Track ground time for coyote time
    if (this.player.body.touching.down) {
      this.lastGroundTime = this.time.now;
    }
    
    const canJump = this.time.now - this.lastGroundTime < CONFIG.coyoteTime;
    
    // State transitions
    if (this.stateMachine.is('climb')) {
      this.updateClimbState(delta);
    } else if (this.stateMachine.is('stumble')) {
      this.stumbleTimer -= delta;
      if (this.stumbleTimer <= 0) {
        this.stateMachine.setState('run');
      }
    } else if (this.stateMachine.is('dead')) {
      // Dead state - do nothing
    } else {
      // Normal movement states
      if (this.inputManager.isPressed('crouch') && this.player.body.touching.down) {
        this.stateMachine.setState('crouch');
        this.player.body.setSize(CONFIG.playerWidth, CONFIG.crouchHeight);
        this.player.setTexture('player-crouch');
      } else if (this.inputManager.justPressed('jump') && canJump) {
        this.stateMachine.setState('jump');
        this.player.body.setVelocityY(CONFIG.jumpVelocity);
        this.player.body.setSize(CONFIG.playerWidth, CONFIG.playerHeight);
        this.player.setTexture('player-run');
        this.playSound(440, 100);
      } else if (!this.player.body.touching.down) {
        this.stateMachine.setState('jump');
      } else {
        this.stateMachine.setState('run');
        this.player.body.setSize(CONFIG.playerWidth, CONFIG.playerHeight);
        this.player.setTexture('player-run');
      }
    }
  }

  updateClimbState(delta) {
    const leftPressed = this.inputManager.justPressed('left');
    const rightPressed = this.inputManager.justPressed('right');
    const timeSinceLastInput = this.time.now - this.climbLastInputTime;
    
    // Check for alternating input
    if (leftPressed && this.climbLastInput === 'right' && timeSinceLastInput < CONFIG.climbInputWindow) {
      this.climbProgress += 10;
      this.climbLastInput = 'left';
      this.climbLastInputTime = this.time.now;
      this.playSound(600, 50);
    } else if (rightPressed && this.climbLastInput === 'left' && timeSinceLastInput < CONFIG.climbInputWindow) {
      this.climbProgress += 10;
      this.climbLastInput = 'right';
      this.climbLastInputTime = this.time.now;
      this.playSound(600, 50);
    } else if (leftPressed) {
      this.climbLastInput = 'left';
      this.climbLastInputTime = this.time.now;
      this.climbProgress += 2;
    } else if (rightPressed) {
      this.climbLastInput = 'right';
      this.climbLastInputTime = this.time.now;
      this.climbProgress += 2;
    }
    
    // Decay progress if too slow
    if (timeSinceLastInput > CONFIG.climbInputWindow) {
      this.climbProgress = Math.max(0, this.climbProgress - delta * 0.05);
    }
    
    // Complete climb
    if (this.climbProgress >= CONFIG.climbMeterMax) {
      this.completeClimb();
    }
  }

  completeClimb() {
    const perfect = this.climbProgress >= CONFIG.climbMeterMax && 
                     this.time.now - this.climbLastInputTime < CONFIG.climbInputWindow;
    
    this.score += perfect ? CONFIG.perfectClimbBonus : CONFIG.climbBonus;
    this.playSound(800, 200);
    
    this.stateMachine.setState('run');
    this.climbProgress = 0;
    this.rooftopTimer = CONFIG.rooftopDuration;
    
    // Remove the building being climbed
    if (this.currentBuilding) {
      this.buildingPool.release(this.currentBuilding);
      const index = this.buildings.indexOf(this.currentBuilding);
      if (index > -1) this.buildings.splice(index, 1);
      this.currentBuilding = null;
    }
    
    this.showHint('AMAZING!', 1000);
  }

  updatePlayerMovement(delta) {
    if (this.stateMachine.is('climb') || this.stateMachine.is('dead')) {
      this.player.body.setVelocityX(0);
      return;
    }
    
    // Lane switching
    if (this.inputManager.justPressed('left') && this.targetLane > 0) {
      this.targetLane--;
      this.playSound(300, 50);
    }
    if (this.inputManager.justPressed('right') && this.targetLane < CONFIG.laneCount - 1) {
      this.targetLane++;
      this.playSound(300, 50);
    }
    
    // Smooth lane interpolation
    const targetX = CONFIG.width / 2 + (this.targetLane - 1) * CONFIG.laneWidth;
    const diffX = targetX - this.player.x;
    
    if (Math.abs(diffX) > 2) {
      this.player.body.setVelocityX(diffX * 5);
      this.cameraRoll = Phaser.Math.Linear(this.cameraRoll, diffX * CONFIG.rollAmount, 0.1);
    } else {
      this.player.body.setVelocityX(0);
      this.player.x = targetX;
      this.currentLane = this.targetLane;
      this.cameraRoll = Phaser.Math.Linear(this.cameraRoll, 0, 0.1);
    }
    
    // Speed control
    if (this.inputManager.isPressed('up')) {
      this.gameSpeed = Math.min(CONFIG.maxSpeed, this.gameSpeed + CONFIG.speedIncrement * delta / 1000);
    }
    if (this.inputManager.isPressed('down')) {
      this.gameSpeed = Math.max(CONFIG.minSpeed, this.gameSpeed - CONFIG.speedIncrement * delta / 1000);
    }
  }

  updateWorld(delta) {
    const scrollSpeed = this.gameSpeed * delta / 1000;
    
    // Scroll ground tiles
    this.groundTiles.forEach(tile => {
      tile.y += scrollSpeed;
      if (tile.y > CONFIG.height + 256) {
        tile.y -= 256 * this.groundTiles.length;
      }
      tile.tilePositionY -= scrollSpeed;
    });
    
    // Scroll side buildings
    this.sideProps.forEach(prop => {
      prop.y += scrollSpeed;
      if (prop.y > CONFIG.height + 400) {
        prop.y -= 400 * 4;
      }
    });
    
    // Spawn new obstacles
    this.spawnTimer += delta;
    if (this.spawnTimer > Phaser.Math.Between(CONFIG.minSpawnInterval, CONFIG.maxSpawnInterval) / this.difficulty) {
      this.spawnObstacle();
      this.spawnTimer = 0;
    }
  }

  spawnObstacle() {
    // Random chance for building
    if (Math.random() < CONFIG.buildingSpawnChance * this.difficulty) {
      this.spawnBuilding();
      return;
    }
    
    // Regular obstacle
    const lane = Phaser.Math.Between(0, CONFIG.laneCount - 1);
    const type = Math.random() < 0.5 ? 'tall' : 'low';
    
    const obstacle = this.obstaclePool.get();
    obstacle.setTexture(`obstacle-${type}`);
    obstacle.setPosition(
      CONFIG.width / 2 + (lane - 1) * CONFIG.laneWidth,
      -100
    );
    obstacle.setData('type', type);
    obstacle.setData('lane', lane);
    
    if (type === 'tall') {
      obstacle.body.setSize(CONFIG.laneWidth * 0.8, 120);
      obstacle.setDisplaySize(CONFIG.laneWidth * 0.8, 120);
    } else {
      obstacle.body.setSize(CONFIG.laneWidth * 0.8, 60);
      obstacle.setDisplaySize(CONFIG.laneWidth * 0.8, 60);
    }
    
    obstacle.setVisible(true);
    obstacle.setActive(true);
    this.obstacles.push(obstacle);
  }

  spawnBuilding() {
    const building = this.buildingPool.get();
    building.setPosition(CONFIG.width / 2, -300);
    building.setVisible(true);
    building.setActive(true);
    this.buildings.push(building);
  }

  updateObstacles(delta) {
    const scrollSpeed = this.gameSpeed * delta / 1000;
    
    // Update regular obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obstacle = this.obstacles[i];
      obstacle.y += scrollSpeed;
      
      // Remove if off screen
      if (obstacle.y > CONFIG.height + 100) {
        this.obstacles.splice(i, 1);
        this.obstaclePool.release(obstacle);
      }
    }
    
    // Update buildings
    for (let i = this.buildings.length - 1; i >= 0; i--) {
      const building = this.buildings[i];
      
      if (this.stateMachine.is('climb') && building === this.currentBuilding) {
        // Don't scroll during climb
        continue;
      }
      
      building.y += scrollSpeed;
      
      // Remove if off screen
      if (building.y > CONFIG.height + 300) {
        this.buildings.splice(i, 1);
        this.buildingPool.release(building);
      }
    }
  }

  updateCamera(delta) {
    // Head bob
    if (this.stateMachine.is('run') && this.player.body.touching.down) {
      this.bobPhase += CONFIG.bobSpeed * delta / 16;
      const bob = Math.sin(this.bobPhase) * CONFIG.bobAmount;
      this.cameras.main.setScroll(0, -bob);
    }
    
    // FOV breath based on speed
    const speedRatio = (this.gameSpeed - CONFIG.minSpeed) / (CONFIG.maxSpeed - CONFIG.minSpeed);
    this.fovBreath = Phaser.Math.Linear(
      this.fovBreath,
      speedRatio * CONFIG.fovBreathMax,
      0.05
    );
    
    // Apply camera roll
    this.cameras.main.setRotation(this.cameraRoll);
  }

  updateScore(delta) {
    if (this.stateMachine.isAny('run', 'jump', 'crouch')) {
      const distance = this.gameSpeed * delta / 1000;
      this.distance += distance;
      this.score += Math.floor(distance * CONFIG.scorePerMeter / 100);
    }
  }

  checkCollisions() {
    if (this.stateMachine.isAny('dead', 'stumble', 'climb')) return;
    
    const playerBounds = this.player.getBounds();
    
    // Check obstacles
    for (const obstacle of this.obstacles) {
      if (!obstacle.active) continue;
      
      const obstacleBounds = obstacle.getBounds();
      if (Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, obstacleBounds)) {
        const type = obstacle.getData('type');
        const correctAction = type === 'tall' ? 'jump' : 'crouch';
        const currentAction = this.stateMachine.state;
        
        if (currentAction !== correctAction) {
          this.handleMistake();
          this.showHint(type === 'tall' ? 'SHOULD HAVE JUMPED!' : 'SHOULD HAVE DUCKED!', 800);
        } else {
          // Success bonus
          const bonus = type === 'tall' ? CONFIG.jumpBonus : CONFIG.crouchBonus;
          this.score += bonus;
          this.playSound(700, 80);
        }
        
        // Remove obstacle
        const index = this.obstacles.indexOf(obstacle);
        if (index > -1) this.obstacles.splice(index, 1);
        this.obstaclePool.release(obstacle);
      }
    }
    
    // Check buildings
    for (const building of this.buildings) {
      if (!building.active) continue;
      
      const buildingBounds = new Phaser.Geom.Rectangle(
        building.x - CONFIG.laneWidth * 1.5,
        building.y - 300,
        CONFIG.laneWidth * 3,
        600
      );
      
      if (Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, buildingBounds)) {
        // Start climb
        this.startClimb(building);
      }
    }
  }

  startClimb(building) {
    this.stateMachine.setState('climb');
    this.climbProgress = 0;
    this.climbLastInput = '';
    this.climbLastInputTime = this.time.now;
    this.currentBuilding = building;
    this.player.body.setVelocity(0, 0);
    this.showHint('CLIMB! Alternate LEFT / RIGHT!', 0);
    this.playSound(500, 150);
  }

  handleMistake() {
    const now = this.time.now;
    
    // Add mistake
    this.mistakes.push(now);
    
    // Remove old mistakes outside window
    this.mistakes = this.mistakes.filter(time => now - time < CONFIG.mistakeWindow);
    
    // Check for death
    if (this.mistakes.length >= CONFIG.maxMistakes) {
      this.die();
    } else {
      // Stumble
      this.stateMachine.setState('stumble');
      this.stumbleTimer = CONFIG.stumbleRecoveryTime;
      this.score = Math.max(0, this.score - CONFIG.stumblePenalty);
      this.gameSpeed = Math.max(CONFIG.minSpeed, this.gameSpeed * 0.7);
      this.playSound(200, 200);
    }
  }

  die() {
    this.stateMachine.setState('dead');
    this.gameOver = true;
    this.player.body.setVelocity(0, 0);
    this.playSound(100, 500);
    
    // Save best score
    const bestScore = parseInt(localStorage.getItem('bestScore') || '0');
    if (this.score > bestScore) {
      localStorage.setItem('bestScore', this.score.toString());
    }
    
    // Show game over
    this.finalScoreText.setText(`SCORE: ${this.score}`);
    this.bestScoreText.setText(`BEST: ${Math.max(this.score, bestScore)}`);
    this.gameOverOverlay.setVisible(true);
  }

  pauseGame(pause) {
    this.paused = pause;
    this.pauseOverlay.setVisible(pause);
    
    if (pause) {
      this.physics.pause();
    } else {
      this.physics.resume();
    }
  }

  restartGame() {
    this.scene.restart();
  }

  showHint(text, duration = 1500) {
    this.hintText.setText(text);
    this.hintText.setAlpha(1);
    
    this.tweens.killTweensOf(this.hintText);
    
    if (duration > 0) {
      this.tweens.add({
        targets: this.hintText,
        alpha: 0,
        duration: 300,
        delay: duration,
        ease: 'Power2'
      });
    }
  }

  updateUI() {
    // Score display
    this.scoreText.setText(
      `SCORE: ${this.score}\n` +
      `SPEED: ${Math.floor(this.gameSpeed)}\n` +
      `DIST: ${Math.floor(this.distance)}m`
    );
    
    // Climb meter
    if (this.stateMachine.is('climb')) {
      const meterW = 300;
      const meterH = 30;
      const meterX = CONFIG.width / 2 - meterW / 2;
      const meterY = CONFIG.height - 80;
      
      this.climbMeterBg.clear();
      this.climbMeterBg.fillStyle(0x000000, 0.8);
      this.climbMeterBg.fillRect(meterX, meterY, meterW, meterH);
      
      this.climbMeter.clear();
      this.climbMeter.fillStyle(0x00ff88);
      this.climbMeter.fillRect(
        meterX,
        meterY,
        (this.climbProgress / CONFIG.climbMeterMax) * meterW,
        meterH
      );
      
      this.climbMeter.lineStyle(2, 0xffffff);
      this.climbMeter.strokeRect(meterX, meterY, meterW, meterH);
    } else {
      this.climbMeter.clear();
      this.climbMeterBg.clear();
      
      if (this.hintText.alpha > 0 && !this.stateMachine.is('stumble')) {
        this.hintText.setAlpha(0);
      }
    }
  }
}

// ============================================================================
// INITIALIZE GAME
// ============================================================================

const gameConfig = {
  type: Phaser.AUTO,
  width: CONFIG.width,
  height: CONFIG.height,
  parent: 'game-container',
  backgroundColor: '#1a1a2e',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: CONFIG.gravity },
      debug: false
    }
  },
  scene: [BootScene, PlayScene]
};

// Start the game once all classes are defined
console.log('Starting Parkour Master...');
console.log('Phaser version:', Phaser.VERSION);
console.log('Three.js loaded:', typeof THREE !== 'undefined');

game = new Phaser.Game(gameConfig);

console.log('Game initialized successfully!');
