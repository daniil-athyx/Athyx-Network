(function initParticles() {
  // Only create once
  if (document.getElementById("particlesCanvas")) return;

  const canvas = document.createElement("canvas");
  canvas.id = "particlesCanvas";
  Object.assign(canvas.style, {
    position: "fixed",
    top: "0",
    left: "0",
    width: "100%",
    height: "100%",
    zIndex: "0",
    pointerEvents: "none"
  });
  document.body.insertBefore(canvas, document.body.firstChild);

  // Push all direct children (except canvas and scripts) above the particles
  Array.from(document.body.children).forEach(child => {
    if (child !== canvas && child.tagName !== 'SCRIPT' && child.tagName !== 'STYLE') {
      const style = window.getComputedStyle(child);
      if (style.position === 'static') {
        child.style.position = 'relative';
      }
      if (style.zIndex === 'auto') {
        child.style.zIndex = '1';
      }
    }
  });

  const ctx = canvas.getContext("2d");
  let particles = [];
  let animationFrameId;

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function createParticles() {
    particles = [];
    const numParticles = Math.floor(window.innerWidth / 22);
    for (let i = 0; i < numParticles; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radius: Math.random() * 5 + 3.5,
        vx: (Math.random() - 0.5) * 0.45,
        vy: Math.random() * 0.85 + 0.35,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: Math.random() * 0.02 + 0.008,
        swayAmp: Math.random() * 0.45 + 0.15,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.018,
        alpha: Math.random() * 0.45 + 0.2
      });
    }
  }

  function drawSnowflake(x, y, radius, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineWidth = Math.max(0.8, radius * 0.14);
    ctx.lineCap = "round";

    const branchPos = radius * 0.58;
    const branchLen = radius * 0.36;

    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);

      // Main spoke
      ctx.moveTo(0, 0);
      ctx.lineTo(cosA * radius, sinA * radius);

      // Two crystalline side branches per spoke
      const bx = cosA * branchPos;
      const by = sinA * branchPos;
      const b1 = a - Math.PI / 4;
      const b2 = a + Math.PI / 4;

      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(b1) * branchLen, by + Math.sin(b1) * branchLen);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(b2) * branchLen, by + Math.sin(b2) * branchLen);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const rootStyles = getComputedStyle(document.documentElement);
    let accentColor = rootStyles.getPropertyValue('--accent').trim();

    if (!accentColor || accentColor.startsWith('rgba')) {
      accentColor = '#ffffff';
    }

    ctx.strokeStyle = accentColor;

    particles.forEach(p => {
      p.swayPhase += p.swaySpeed;
      p.x += p.vx + Math.sin(p.swayPhase) * p.swayAmp;
      p.y += p.vy;
      p.angle += p.spin;

      if (p.x < -p.radius * 2) p.x = canvas.width + p.radius * 2;
      if (p.x > canvas.width + p.radius * 2) p.x = -p.radius * 2;
      if (p.y > canvas.height + p.radius * 2) {
        p.y = -p.radius * 2;
        p.x = Math.random() * canvas.width;
      }
      if (p.y < -p.radius * 2) p.y = canvas.height + p.radius * 2;

      ctx.globalAlpha = p.alpha;
      drawSnowflake(p.x, p.y, p.radius, p.angle);
    });
    ctx.globalAlpha = 1;
    animationFrameId = requestAnimationFrame(drawParticles);
  }

  function toggleParticlesAnimation(active) {
    if (active) {
      if (!animationFrameId) {
        createParticles();
        drawParticles();
      }
    } else {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  const particlesActive = localStorage.getItem("athyx_flying_particles") !== "false";
  toggleParticlesAnimation(particlesActive);

  window.addEventListener("message", (event) => {
    if (event.data && event.data.action === "athyx_flying_particles_change") {
      toggleParticlesAnimation(event.data.active);
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key === "athyx_flying_particles") {
      toggleParticlesAnimation(event.newValue === "true");
    }
  });
})();
