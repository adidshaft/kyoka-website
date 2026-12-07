document.addEventListener("DOMContentLoaded", () => {
    // 1. Navbar Scroll Effect
    const navbar = document.querySelector('.navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    // 2. Scroll Reveal Animations
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.15
    };

    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    const revealElements = document.querySelectorAll('.reveal-on-scroll');
    revealElements.forEach(el => observer.observe(el));

    // trigger initial reveal manually with slight delay for navbar
    setTimeout(() => {
        document.querySelector('.reveal-nav')?.classList.add('visible');
    }, 100);

    // 3. Magnetic / Tilt effect for Product Cards
    const productCards = document.querySelectorAll('.product-card');

    productCards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            // Calculate tilt
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const tiltX = (y - centerY) / 20; // Max tilt up/down
            const tiltY = (centerX - x) / 20; // Max tilt left/right

            card.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale3d(1.02, 1.02, 1.02)`;
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
        });
    });

    // 4. Theme Toggle
    const themeBtn = document.getElementById('theme-toggle');
    const sunIcon = document.querySelector('.sun-icon');
    const moonIcon = document.querySelector('.moon-icon');

    // Set default theme state based on prefers-color-scheme or localStorage
    const savedTheme = localStorage.getItem('theme');

    // Initialize light theme by default since user asked for it specifically for the parent org
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        sunIcon.style.display = 'block';
        moonIcon.style.display = 'none';
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
        sunIcon.style.display = 'none';
        moonIcon.style.display = 'block';
    }

    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            if (currentTheme === 'light') {
                document.documentElement.setAttribute('data-theme', 'dark');
                localStorage.setItem('theme', 'dark');
                sunIcon.style.display = 'block';
                moonIcon.style.display = 'none';
            } else {
                document.documentElement.setAttribute('data-theme', 'light');
                localStorage.setItem('theme', 'light');
                sunIcon.style.display = 'none';
                moonIcon.style.display = 'block';
            }
        });
    }

    // 5. Sakura Animation
    const sakuraBtn = document.getElementById('sakura-btn');
    const heroSakuraBtn = document.getElementById('hero-sakura-btn');
    const sakuraContainer = document.getElementById('sakura-container');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const ambientPetalCount = 2;
    let lastSakuraBurst = -Infinity;
    let lastSakuraPointer = null;
    let sakuraWindFrame = 0;
    let sakuraWindLastFrame = 0;
    const sakuraSwishes = [];
    const sakuraPetalMotion = new Map();

    if (sakuraContainer) {
        if (sakuraBtn) {
            sakuraBtn.addEventListener('click', () => {
                createSakuraBurst();
            });
        }
        if (heroSakuraBtn) {
            heroSakuraBtn.addEventListener('click', () => {
                createSakuraBurst();
            });
        }

        // Start with a few petals already drifting through the viewport.
        topUpAmbientPetals();

        setInterval(() => {
            topUpAmbientPetals();
        }, 2400);

        // A mouse swish only catches existing petals close to its swept path.
        window.addEventListener('pointermove', queueSakuraWind, { passive: true });
        window.addEventListener('pointerout', (event) => {
            if (!event.relatedTarget) lastSakuraPointer = null;
        });
        window.addEventListener('blur', resetSakuraWind);
        finePointer.addEventListener('change', resetSakuraWind);

        window.addEventListener('pageshow', topUpAmbientPetals);
        window.addEventListener('focus', topUpAmbientPetals);
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                resetSakuraWind();
            } else {
                topUpAmbientPetals();
            }
        });
        reducedMotion.addEventListener('change', () => {
            if (reducedMotion.matches) {
                resetSakuraWind();
            } else {
                topUpAmbientPetals();
            }
        });
    }

    function queueSakuraWind(event) {
        if (reducedMotion.matches || !finePointer.matches || event.pointerType !== 'mouse' || !sakuraContainer) {
            return;
        }

        const now = performance.now();
        const currentPointer = { x: event.clientX, y: event.clientY, time: now };

        if (!lastSakuraPointer || now - lastSakuraPointer.time > 220) {
            lastSakuraPointer = currentPointer;
            return;
        }

        const previousPointer = lastSakuraPointer;
        lastSakuraPointer = currentPointer;
        const dx = currentPointer.x - previousPointer.x;
        const dy = currentPointer.y - previousPointer.y;
        const length = Math.hypot(dx, dy);
        const speed = length / Math.max(1, now - previousPointer.time);

        if (speed < 0.08 || length < 1) return;

        sakuraSwishes.push({ x: previousPointer.x, y: previousPointer.y, dx, dy, length, speed });
        // Bound pending work even on high-frequency mice. Layout is read once per frame.
        if (sakuraSwishes.length > 32) sakuraSwishes.shift();
        if (!sakuraWindFrame) {
            sakuraWindFrame = requestAnimationFrame(animateSakuraWind);
        }
    }

    function animateSakuraWind(timestamp) {
        const elapsed = sakuraWindLastFrame ? Math.min((timestamp - sakuraWindLastFrame) / 1000, 0.05) : 1 / 60;
        sakuraWindLastFrame = timestamp;
        const swishes = sakuraSwishes.splice(0);
        const catchRadius = 80;

        if (swishes.length) {
            sakuraContainer.querySelectorAll('.sakura-petal').forEach((petal) => {
                const bounds = petal.getBoundingClientRect();
                const x = bounds.left + bounds.width / 2;
                const y = bounds.top + bounds.height / 2;

                swishes.forEach((swish) => {
                    // Test the whole segment so a fast sweep cannot skip a petal.
                    const along = Math.max(0, Math.min(1,
                        ((x - swish.x) * swish.dx + (y - swish.y) * swish.dy) / (swish.length * swish.length)));
                    const distance = Math.hypot(x - swish.x - along * swish.dx, y - swish.y - along * swish.dy);
                    if (distance >= catchRadius) return;

                    let motion = sakuraPetalMotion.get(petal);
                    if (!motion) {
                        motion = { x: 0, y: 0, vx: 0, vy: 0 };
                        sakuraPetalMotion.set(petal, motion);
                    }

                    const proximity = 1 - distance / catchRadius;
                    const impulse = Math.min(900, swish.speed * 650) * proximity * proximity
                        * (1 - Math.exp(-swish.length / 42));
                    motion.vx += swish.dx / swish.length * impulse;
                    motion.vy += swish.dy / swish.length * impulse;
                    const speed = Math.hypot(motion.vx, motion.vy);
                    if (speed > 900) {
                        motion.vx *= 900 / speed;
                        motion.vy *= 900 / speed;
                    }
                });
            });
        }

        const drag = 3.8;
        const decay = Math.exp(-drag * elapsed);
        let moving = false;
        sakuraPetalMotion.forEach((motion, petal) => {
            if (!petal.isConnected) {
                sakuraPetalMotion.delete(petal);
                return;
            }
            if (!motion.vx && !motion.vy) return;

            motion.x += motion.vx * (1 - decay) / drag;
            motion.y += motion.vy * (1 - decay) / drag;
            motion.vx *= decay;
            motion.vy *= decay;
            // Move the button itself, keeping the visual and its hit target together.
            // The separate CSS transform keeps the original fall running uninterrupted.
            petal.style.translate = `${motion.x.toFixed(2)}px ${motion.y.toFixed(2)}px`;
            if (Math.hypot(motion.vx, motion.vy) < 2) {
                motion.vx = 0;
                motion.vy = 0;
            } else {
                moving = true;
            }
        });

        sakuraWindFrame = moving ? requestAnimationFrame(animateSakuraWind) : 0;
        if (!moving) sakuraWindLastFrame = 0;
    }

    function resetSakuraWind() {
        cancelAnimationFrame(sakuraWindFrame);
        lastSakuraPointer = null;
        sakuraWindFrame = 0;
        sakuraWindLastFrame = 0;
        sakuraSwishes.length = 0;
        sakuraPetalMotion.forEach((motion) => {
            motion.vx = 0;
            motion.vy = 0;
        });
    }

    function topUpAmbientPetals() {
        if (reducedMotion.matches || !sakuraContainer) {
            return;
        }

        const currentAmbientPetals = sakuraContainer.querySelectorAll('.sakura-petal--ambient').length;
        const petalsToAdd = Math.max(0, ambientPetalCount - currentAmbientPetals);

        for (let i = 0; i < petalsToAdd; i++) {
            // Ambient petals always enter from the top; only the tap burst fills the sky.
            createSakuraPetal(true);
        }
    }

    function createSakuraPetal(ambient = false, elapsed = 0) {
        if (reducedMotion.matches || !sakuraContainer || sakuraContainer.childElementCount >= 70) {
            return;
        }

        const petal = document.createElement('button');
        petal.type = 'button';
        petal.className = `sakura-petal${ambient ? ' sakura-petal--ambient' : ''}`;
        petal.setAttribute('aria-label', 'Make more sakura petals fall');
        // The persistent sakura controls provide the keyboard entry points.
        petal.tabIndex = -1;
        petal.style.setProperty('--petal-size', `${Math.random() * 8 + 9}px`);
        petal.style.setProperty('--petal-drift', `${Math.random() * 100 - 50}px`);
        petal.style.left = `${Math.random() * 88 + 4}%`;

        petal.addEventListener('pointerdown', (event) => {
            event.preventDefault();
            createSakuraBurst();
        });
        petal.addEventListener('click', () => {
            createSakuraBurst();
        });

        const fallDuration = ambient ? Math.random() * 4 + 12 : Math.random() * 3 + 4;
        petal.style.animationDuration = `${fallDuration}s`;
        petal.style.animationDelay = `${-elapsed}s`;
        sakuraContainer.appendChild(petal);
        setTimeout(() => {
            sakuraPetalMotion.delete(petal);
            petal.remove();
        }, (fallDuration - elapsed) * 1000);
    }

    function createSakuraBurst() {
        const now = performance.now();
        if (reducedMotion.matches || now - lastSakuraBurst < 900) {
            return;
        }
        lastSakuraBurst = now;

        for (let i = 0; i < 35; i++) {
            if (i < 3) {
                createSakuraPetal();
            } else {
                setTimeout(() => createSakuraPetal(), (i - 3) * 50);
            }
        }
    }
});
