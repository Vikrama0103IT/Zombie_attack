const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const playBtn = document.getElementById("playBtn");
const startScreen = document.getElementById("startScreen");
const scoreText = document.getElementById("score");

/* IMAGES */
const bgImg = new Image();
bgImg.src = "Zombiebg.png";
const gunImg = new Image();
gunImg.src = "Gun_image.png";
const zombieImg = new Image();
zombieImg.src = "Zombie.png";

/* GAME STATE */
let zombies = [];
let bullets = [];
let muzzleFlashes = [];
let score = 0;
let running = false;

const MAX_ZOMBIES = 5;

/* 🔫 GUN */
const gun = {
    x: canvas.width / 2,
    y: canvas.height - 170,
    width: 110,
    height: 145,
    speed: 7,
    tilt: 0
};

/* INPUT FLAGS */
let left=false, right=false, up=false, down=false;

/* KEYBOARD */
document.addEventListener("keydown", e=>{
    if(e.key==="ArrowLeft") left=true;
    if(e.key==="ArrowRight") right=true;
    if(e.key==="ArrowUp") up=true;
    if(e.key==="ArrowDown") down=true;
    if(e.code==="Space") shoot();        // 🔥 SPACE = FIRE
});
document.addEventListener("keyup", e=>{
    if(e.key==="ArrowLeft") left=false;
    if(e.key==="ArrowRight") right=false;
    if(e.key==="ArrowUp") up=false;
    if(e.key==="ArrowDown") down=false;
});

/* 🔥 TOUCH CONTROLS (ANY TAP = FIRE) */
let touchStartTime = 0;
document.addEventListener("touchstart", e=>{
    touchStartTime = Date.now();

    const touch = e.touches[0];
    if(!touch) return;

    const rect = canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    left = right = up = down = false;

    // directional zones
    if(x < canvas.width * 0.33) left = true;
    else if(x > canvas.width * 0.66) right = true;

    if(y < canvas.height * 0.33) up = true;
    else if(y > canvas.height * 0.66) down = true;
},{passive:true});

document.addEventListener("touchend", e=>{
    const duration = Date.now() - touchStartTime;

    // 🔥 QUICK TAP = FIRE
    if(duration < 200){
        shoot();
    }

    left = right = up = down = false;
},{passive:true});

/* START */
playBtn.onclick = ()=>{
    zombies=[];
    bullets=[];
    muzzleFlashes=[];
    score=0;
    running=true;
    scoreText.textContent="Score: 0";
    startScreen.style.display="none";
    for(let i=0;i<MAX_ZOMBIES;i++) spawnZombie();
};

/* 🧟 ZOMBIES */
function spawnZombie(){
    zombies.push({
        x: Math.random()*canvas.width,
        z: -0.25,
        speed: 0.0014 + Math.random()*0.0006,
        baseSize: 42
    });
}

/* 🎯 MUZZLE POSITION */
function getGunMuzzlePosition(){
    const offsetY = -gun.height/2 + 10;
    const cos = Math.cos(gun.tilt);
    const sin = Math.sin(gun.tilt);
    return {
        x: gun.x - offsetY * sin,
        y: gun.y + offsetY * cos
    };
}

/* 🔫 SHOOT */
function shoot(){
    if(!running) return;

    const m = getGunMuzzlePosition();

    bullets.push({
        x: m.x,
        screenY: m.y,
        z: 0.82
    });

    muzzleFlashes.push({
        x: m.x,
        y: m.y,
        life: 6
    });
}

/* LOOP */
function loop(){
    requestAnimationFrame(loop);
    if(!running) return;

    drawBackground();
    moveGun();
    updateZombies();
    updateBullets();
    drawGun();
    drawMuzzleFlash();
}
loop();

/* BACKGROUND */
function drawBackground(){
    ctx.drawImage(
        bgImg,
        0, bgImg.height*0.35,
        bgImg.width, bgImg.height*0.65,
        0,0,
        canvas.width,canvas.height
    );
}

/* MOVE GUN */
function moveGun(){
    if(left) gun.x -= gun.speed;
    if(right) gun.x += gun.speed;
    if(up) gun.y -= gun.speed * 1.6;
    if(down) gun.y += gun.speed * 0.9;

    gun.x = Math.max(40, Math.min(canvas.width-40, gun.x));
    gun.y = Math.max(canvas.height-380, Math.min(canvas.height-70, gun.y));

    gun.tilt = (gun.x - canvas.width/2) * 0.002;
}

/* DRAW GUN */
function drawGun(){
    ctx.save();
    ctx.translate(gun.x, gun.y);
    ctx.rotate(gun.tilt);
    ctx.drawImage(
        gunImg,
        -gun.width/2,
        -gun.height/2,
        gun.width,
        gun.height
    );
    ctx.restore();
}

/* MUZZLE FLASH */
function drawMuzzleFlash(){
    muzzleFlashes.forEach((f,i)=>{
        const r=14+Math.random()*6;
        const g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,r);
        g.addColorStop(0,"rgba(255,255,200,0.9)");
        g.addColorStop(0.4,"rgba(255,140,0,0.8)");
        g.addColorStop(1,"rgba(255,0,0,0)");
        ctx.fillStyle=g;
        ctx.beginPath();
        ctx.arc(f.x,f.y,r,0,Math.PI*2);
        ctx.fill();
        if(--f.life<=0) muzzleFlashes.splice(i,1);
    });
}

/* BULLETS */
function updateBullets(){
    bullets.forEach((b,bi)=>{
        b.z -= 0.07;
        const y = b.screenY - (1-b.z)*420;

        ctx.strokeStyle="rgba(255,120,0,0.6)";
        ctx.lineWidth=2;
        ctx.beginPath();
        ctx.moveTo(b.x,y+14);
        ctx.lineTo(b.x,y+2);
        ctx.stroke();

        const g=ctx.createRadialGradient(b.x,y,0,b.x,y,6);
        g.addColorStop(0,"#fffde7");
        g.addColorStop(0.4,"#ff9800");
        g.addColorStop(1,"#ff0000");
        ctx.fillStyle=g;
        ctx.beginPath();
        ctx.arc(b.x,y,4,0,Math.PI*2);
        ctx.fill();

        zombies.forEach((z,zi)=>{
            if(Math.abs(b.x-z.x)<26 && Math.abs(b.z-z.z)<0.035){
                bullets.splice(bi,1);
                zombies.splice(zi,1);
                score+=10;
                scoreText.textContent="Score: "+score;
                spawnZombie();
            }
        });

        if(b.z<-0.3) bullets.splice(bi,1);
    });
}

/* ZOMBIES */
function updateZombies(){
    zombies.forEach((z,i)=>{
        z.z += z.speed;
        const scale=0.35+z.z*2.3;
        const y=canvas.height*(0.05+z.z*0.85);
        const size=z.baseSize*scale;
        ctx.drawImage(zombieImg,z.x-size/2,y-size,size,size*1.5);
        if(z.z>1.1){ zombies.splice(i,1); spawnZombie(); }
    });
}
