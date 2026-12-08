// HostelCare — Main Application Controller
import { auth, db, storage } from './firebase-config.js';
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  increment,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-storage.js';

document.addEventListener('DOMContentLoaded', () => {
  // ==========================================
  // 0. Real Live Dynamic Aurora, Nebula, Waves & Particle Wallpaper
  // ==========================================
  const prefersReducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  (function initLiveWallpaper() {
    const canvas = document.getElementById('aurora-canvas');
    const cursorGlow = document.getElementById('cursor-glow');
    const blobs = document.querySelectorAll('.aurora-blob');
    if (!canvas || prefersReducedMotion) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    let particles = [];
    let nebulae = [];
    let rafId = null;
    let time = 0;

    // Smooth interpolated pointer state for mouse-following glow & subtle parallax
    const pointer = {
      active: false,
      targetX: window.innerWidth * 0.5,
      targetY: window.innerHeight * 0.35,
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.35
    };

    const particleColors = [
      [59, 130, 246],   // Electric Blue
      [34, 211, 238],   // Neon Cyan
      [139, 92, 246],   // Vibrant Purple
      [147, 197, 253]   // Soft Starlight Blue
    ];

    function initNebulae() {
      nebulae = [
        { xPct: 0.22, yPct: 0.25, rPct: 0.42, speed: 0.24, phase: 0.0, color: [37, 99, 235] },
        { xPct: 0.78, yPct: 0.32, rPct: 0.38, speed: 0.19, phase: 2.1, color: [124, 58, 237] },
        { xPct: 0.50, yPct: 0.75, rPct: 0.44, speed: 0.22, phase: 4.2, color: [6, 182, 212] }
      ];
    }

    function createParticle(randomY) {
      const rgb = particleColors[Math.floor(Math.random() * particleColors.length)];
      return {
        x: Math.random() * (width || window.innerWidth),
        y: randomY ? Math.random() * (height || window.innerHeight) : (height || window.innerHeight) + 24,
        r: 1.2 + Math.random() * 2.5,
        vx: (Math.random() - 0.5) * 0.28,
        vy: -(0.22 + Math.random() * 0.48),
        alpha: 0.25 + Math.random() * 0.55,
        twinkleSpeed: 0.015 + Math.random() * 0.025,
        twinklePhase: Math.random() * Math.PI * 2,
        rgb
      };
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 640 ? 24 : 52;
      if (particles.length === 0) {
        for (let i = 0; i < targetCount; i++) {
          particles.push(createParticle(true));
        }
      } else if (particles.length > targetCount) {
        particles.length = targetCount;
      } else {
        while (particles.length < targetCount) {
          particles.push(createParticle(true));
        }
      }
    }

    function drawAuroraRibbon(baseY, amplitude, freq, phaseShift, thickness, colors, isLight) {
      const grad = ctx.createLinearGradient(0, baseY - thickness, width, baseY + thickness);
      grad.addColorStop(0, `rgba(${colors[0]}, 0)`);
      grad.addColorStop(0.22, `rgba(${colors[0]}, ${isLight ? 0.16 : 0.24})`);
      grad.addColorStop(0.5, `rgba(${colors[1]}, ${isLight ? 0.18 : 0.30})`);
      grad.addColorStop(0.78, `rgba(${colors[2]}, ${isLight ? 0.14 : 0.22})`);
      grad.addColorStop(1, `rgba(${colors[2]}, 0)`);

      ctx.beginPath();
      const step = Math.max(24, Math.floor(width / 32));
      for (let x = -step; x <= width + step; x += step) {
        const wave1 = Math.sin(x * freq + time * 0.8 + phaseShift) * amplitude;
        const wave2 = Math.cos(x * freq * 0.6 - time * 0.55 + phaseShift) * (amplitude * 0.45);
        const y = baseY + wave1 + wave2;
        if (x === -step) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      for (let x = width + step; x >= -step; x -= step) {
        const wave1 = Math.sin(x * freq + time * 0.8 + phaseShift + 0.6) * (amplitude * 0.85);
        const wave2 = Math.cos(x * freq * 0.5 - time * 0.4 + phaseShift) * (amplitude * 0.4);
        const y = baseY + thickness + wave1 + wave2;
        ctx.lineTo(x, y);
      }

      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }

    function drawNeonWaveLine(baseY, amplitude, freq, speed, colorRgb, alpha) {
      ctx.beginPath();
      const step = Math.max(16, Math.floor(width / 48));
      for (let x = 0; x <= width + step; x += step) {
        const y = baseY +
          Math.sin(x * freq + time * speed) * amplitude +
          Math.cos(x * freq * 1.4 - time * speed * 0.7) * (amplitude * 0.35);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const lineGrad = ctx.createLinearGradient(0, 0, width, 0);
      lineGrad.addColorStop(0, `rgba(${colorRgb}, 0)`);
      lineGrad.addColorStop(0.3, `rgba(${colorRgb}, ${alpha})`);
      lineGrad.addColorStop(0.7, `rgba(${colorRgb}, ${alpha * 0.85})`);
      lineGrad.addColorStop(1, `rgba(${colorRgb}, 0)`);
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    function tick() {
      if (document.hidden) {
        rafId = null;
        return;
      }

      time += 0.012;
      const isLight = document.documentElement.getAttribute('data-mode') === 'light';

      // Ease pointer glow position
      pointer.x += (pointer.targetX - pointer.x) * 0.09;
      pointer.y += (pointer.targetY - pointer.y) * 0.09;

      if (cursorGlow && pointer.active) {
        cursorGlow.style.left = `${pointer.x.toFixed(1)}px`;
        cursorGlow.style.top = `${pointer.y.toFixed(1)}px`;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.globalCompositeOperation = isLight ? 'multiply' : 'lighter';

      // 1. Cosmic Nebula Atmosphere clouds
      for (let i = 0; i < nebulae.length; i++) {
        const n = nebulae[i];
        const cx = width * (n.xPct + Math.sin(time * n.speed + n.phase) * 0.08);
        const cy = height * (n.yPct + Math.cos(time * n.speed * 0.8 + n.phase) * 0.07);
        const radius = Math.max(width, height) * n.rPct;
        const nebGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        const peakAlpha = isLight ? 0.08 : 0.16;
        nebGrad.addColorStop(0, `rgba(${n.color[0]}, ${n.color[1]}, ${n.color[2]}, ${peakAlpha})`);
        nebGrad.addColorStop(0.55, `rgba(${n.color[0]}, ${n.color[1]}, ${n.color[2]}, ${peakAlpha * 0.35})`);
        nebGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = nebGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Flowing Blue & Purple Aurora Borealis Ribbons
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';
      drawAuroraRibbon(
        height * 0.20,
        42,
        0.0024,
        0,
        height * 0.24,
        ['29, 78, 216', '34, 211, 238', '139, 92, 246'],
        isLight
      );
      drawAuroraRibbon(
        height * 0.34,
        52,
        0.0019,
        2.1,
        height * 0.22,
        ['124, 58, 237', '59, 130, 246', '6, 182, 212'],
        isLight
      );

      // 3. Moving Neon Cyan Light Waves
      drawNeonWaveLine(height * 0.28, 26, 0.0036, 1.3, '34, 211, 238', isLight ? 0.22 : 0.36);
      drawNeonWaveLine(height * 0.42, 32, 0.0028, -1.05, '139, 92, 246', isLight ? 0.16 : 0.28);
      drawNeonWaveLine(height * 0.68, 24, 0.0031, 0.9, '59, 130, 246', isLight ? 0.18 : 0.26);

      // 4. Floating Glowing Particles + Pointer Glow Accent
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.twinklePhase += p.twinkleSpeed;

        if (p.y < -24 || p.x < -24 || p.x > width + 24) {
          particles[i] = createParticle(false);
          continue;
        }

        const twinkle = 0.72 + Math.sin(p.twinklePhase) * 0.28;
        let boost = 1;
        if (pointer.active) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 150) {
            boost = 1 + (1 - dist / 150) * 1.1;
          }
        }

        const baseAlpha = (isLight ? p.alpha * 0.65 : p.alpha) * twinkle * Math.min(boost, 1.8);
        const [r, g, b] = p.rgb;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${baseAlpha * 0.18})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(0.95, baseAlpha)})`;
        ctx.fill();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(tick);
    }

    initNebulae();
    resize();
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    });

    if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('mousemove', (e) => {
        pointer.active = true;
        pointer.targetX = e.clientX;
        pointer.targetY = e.clientY;
        if (cursorGlow) cursorGlow.style.opacity = '1';

        const nx = (e.clientX / window.innerWidth - 0.5) * 26;
        const ny = (e.clientY / window.innerHeight - 0.5) * 20;
        blobs.forEach((blob, idx) => {
          const factor = idx === 0 ? 1 : idx === 1 ? -0.8 : 0.6;
          blob.style.marginLeft = `${(nx * factor).toFixed(1)}px`;
          blob.style.marginTop = `${(ny * factor).toFixed(1)}px`;
        });
      }, { passive: true });

      document.addEventListener('mouseleave', () => {
        pointer.active = false;
        if (cursorGlow) cursorGlow.style.opacity = '0';
      });
    }

    rafId = window.requestAnimationFrame(tick);
  })();

  // ==========================================
  // 1. Dark / Light Mode Manager
  // ==========================================
  const rootEl = document.documentElement;
  const modeToggleBtn = document.getElementById('mode-toggle');
  const modeToggleLabel = document.getElementById('mode-toggle-label');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  function applyMode(mode) {
    const safeMode = mode === 'light' ? 'light' : 'dark';
    rootEl.setAttribute('data-mode', safeMode);
    modeToggleBtn.setAttribute('aria-pressed', String(safeMode === 'dark'));
    modeToggleLabel.textContent = safeMode === 'dark' ? 'Light Mode' : 'Dark Mode';
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', safeMode === 'dark' ? '#060c1f' : '#f2f7ff');
    }
    try {
      localStorage.setItem('hct_mode', safeMode);
    } catch (_) {}
  }

  applyMode(rootEl.getAttribute('data-mode') || 'dark');

  modeToggleBtn.addEventListener('click', () => {
    const nextMode = rootEl.getAttribute('data-mode') === 'dark' ? 'light' : 'dark';
    applyMode(nextMode);
  });

  // ==========================================
  // 2. Navigation & Mobile Menu
  // ==========================================
  const navBar = document.getElementById('main-nav');
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const menuIcon = mobileMenuBtn.querySelector('.menu-icon');
  const closeIcon = mobileMenuBtn.querySelector('.close-icon');

  const navHome = document.getElementById('nav-home');
  const navReport = document.getElementById('nav-report');
  const navTrack = document.getElementById('nav-track');
  const navStaff = document.getElementById('nav-staff');

  const screenHome = document.getElementById('screen-home');
  const screenReport = document.getElementById('screen-report');
  const screenTrack = document.getElementById('screen-track');
  const screenStaff = document.getElementById('screen-staff');

  const navMap = {
    home: { button: navHome, screen: screenHome },
    report: { button: navReport, screen: screenReport },
    track: { button: navTrack, screen: screenTrack },
    staff: { button: navStaff, screen: screenStaff }
  };

  function closeMobileMenu() {
    navBar.classList.remove('open');
    mobileMenuBtn.setAttribute('aria-expanded', 'false');
    menuIcon.style.display = 'block';
    closeIcon.style.display = 'none';
  }

  mobileMenuBtn.addEventListener('click', () => {
    const isOpen = navBar.classList.toggle('open');
    mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
    menuIcon.style.display = isOpen ? 'none' : 'block';
    closeIcon.style.display = isOpen ? 'block' : 'none';
  });

  function navigateTo(pageKey) {
    const target = navMap[pageKey] || navMap.home;
    Object.values(navMap).forEach(({ button, screen }) => {
      const isActive = button === target.button;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-selected', String(isActive));
      screen.classList.toggle('active', screen === target.screen);
    });
    closeMobileMenu();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  navHome.addEventListener('click', () => navigateTo('home'));
  navReport.addEventListener('click', () => navigateTo('report'));
  navTrack.addEventListener('click', () => navigateTo('track'));
  navStaff.addEventListener('click', () => navigateTo('staff'));

  document.getElementById('brand-home-link').addEventListener('click', (e) => {
    e.preventDefault();
    navigateTo('home');
  });

  document.getElementById('hero-get-started-btn').addEventListener('click', () => {
    navigateTo('report');
    setTimeout(() => document.getElementById('complaint-hostel').focus(), 200);
  });
  document.getElementById('hero-report-btn').addEventListener('click', () => {
    navigateTo('report');
    setTimeout(() => document.getElementById('complaint-hostel').focus(), 200);
  });
  document.getElementById('hero-track-btn').addEventListener('click', () => {
    navigateTo('track');
    setTimeout(() => document.getElementById('track-reference').focus(), 200);
  });

  document.querySelectorAll('.footer-link-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigateTo(btn.getAttribute('data-nav-target'));
    });
  });

  // ==========================================
  // 3. Shared Constants, Helpers, Toasts & Modals
  // ==========================================
  const ALLOWED_CATEGORIES = ['Furniture', 'Electricity', 'Plumbing', 'Wi-Fi', 'Cleaning', 'Other'];
  const LEGACY_CATEGORIES = ['Electrical', 'Door/Lock', 'Mess'];
  const VALID_PRIORITIES = ['Low', 'Medium', 'High', 'Emergency'];
  const VALID_STATUSES = ['Submitted', 'Pending', 'In Progress', 'Resolved'];
  const ALL_STORED_STATUSES = ['Submitted', 'Pending', 'Assigned', 'In Progress', 'Resolved'];
  const REF_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  function generateEasyReferenceKey() {
    const randomBytes = new Uint8Array(8);
    window.crypto.getRandomValues(randomBytes);
    let chars = '';
    for (let i = 0; i < 8; i++) {
      chars += REF_ALPHABET[randomBytes[i] % REF_ALPHABET.length];
    }
    return `HCT-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
  }

  function normalizeReferenceInput(rawInput) {
    const trimmed = rawInput.trim();
    if (!trimmed) return '';
    const compact = trimmed.replace(/[\s-]+/g, '').toUpperCase();
    const withPrefix = compact.match(/^HCT([2-9A-HJ-NP-Z]{8})$/);
    if (withPrefix) {
      return `HCT-${withPrefix[1].slice(0, 4)}-${withPrefix[1].slice(4, 8)}`;
    }
    const bare = compact.match(/^([2-9A-HJ-NP-Z]{8})$/);
    if (bare) {
      return `HCT-${bare[1].slice(0, 4)}-${bare[1].slice(4, 8)}`;
    }
    return trimmed;
  }

  function isValidImageSource(value) {
    if (typeof value !== 'string') return false;
    return /^https:\/\/firebasestorage\.googleapis\.com\//.test(value) ||
      /^https:\/\/storage\.googleapis\.com\//.test(value) ||
      /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function normalizeStatusForDisplay(rawStatus) {
    if (rawStatus === 'Assigned') return 'Pending';
    return VALID_STATUSES.includes(rawStatus) ? rawStatus : 'Submitted';
  }

  function statusToClass(status) {
    const normalized = normalizeStatusForDisplay(status);
    switch (normalized) {
      case 'Pending': return 'status-pending';
      case 'In Progress': return 'status-in-progress';
      case 'Resolved': return 'status-resolved';
      default: return 'status-submitted';
    }
  }

  function getComplaintPriority(c) {
    if (VALID_PRIORITIES.includes(c.priority)) return c.priority;
    return c.isUrgent ? 'Emergency' : 'Medium';
  }

  function priorityToClass(priority) {
    switch (priority) {
      case 'Low': return 'priority-badge-low';
      case 'High': return 'priority-badge-high';
      case 'Emergency': return 'priority-badge-emergency';
      default: return 'priority-badge-medium';
    }
  }

  function priorityWeight(priority) {
    switch (priority) {
      case 'Emergency': return 4;
      case 'High': return 3;
      case 'Medium': return 2;
      default: return 1;
    }
  }

  function formatTimestamp(ts) {
    if (!ts || typeof ts.toDate !== 'function') return 'Just now';
    try {
      return ts.toDate().toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      });
    } catch (_) {
      return '—';
    }
  }

  function animateCounter(el, targetValue) {
    if (!el) return;
    const target = Number(targetValue);
    if (!Number.isFinite(target)) {
      el.textContent = '—';
      return;
    }
    if (prefersReducedMotion) {
      el.textContent = String(target);
      return;
    }
    const start = Number.parseInt(el.textContent, 10) || 0;
    if (start === target) {
      el.textContent = String(target);
      return;
    }
    const duration = 380;
    const startTime = performance.now();
    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(start + (target - start) * eased));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    }
    window.requestAnimationFrame(step);
  }

  // Toast Notifications
  const toastContainer = document.getElementById('toast-container');

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 4200);
  }

  async function copyTextWithFeedback(text, labelEl, defaultLabel = 'Copy') {
    if (!text) return;
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch (_) {
      copied = false;
    }

    if (!copied) {
      const temp = document.createElement('input');
      temp.value = text;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      try {
        copied = document.execCommand('copy');
      } catch (_) {
        copied = false;
      }
      document.body.removeChild(temp);
    }

    if (copied) {
      showToast(`Copied ${text} to clipboard`, 'success');
      if (labelEl) {
        if (labelEl._copyTimer) clearTimeout(labelEl._copyTimer);
        labelEl.textContent = 'Copied!';
        labelEl._copyTimer = setTimeout(() => {
          labelEl.textContent = defaultLabel;
        }, 2000);
      }
    }
  }

  // Diagnostic formatter for Firebase Auth / Firestore / Storage errors
  function formatFirebaseError(err, context) {
    const code = err && err.code ? err.code : '';
    switch (code) {
      case 'auth/permission-denied-on-service':
        return (
          'Firebase Error (auth/permission-denied-on-service): Access to the Firebase Auth service was denied. ' +
          'Check Google Cloud Console -> APIs & Services -> Credentials (ensure your API key allows Identity Toolkit API & your domain), ' +
          'verify Email/Password sign-in is enabled under Authentication -> Sign-in method, and check if App Check enforcement is blocking unverified tokens.'
        );
      case 'auth/unauthorized-domain':
        return (
          `Domain not authorized (${window.location.hostname || 'current host'}): Add this domain under Firebase Console -> Authentication -> Settings -> Authorized domains.`
        );
      case 'auth/operation-not-allowed':
        return 'Email/Password sign-in is currently disabled in Firebase Console -> Authentication -> Sign-in method.';
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-email':
        return 'Invalid staff email or password.';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please wait a few minutes and try again.';
      case 'storage/unauthorized':
        return (
          'Firebase Storage blocked image upload (storage/unauthorized). Publish storage.rules in Firebase Console -> Storage -> Rules.'
        );
      case 'storage/retry-limit-exceeded':
      case 'storage/bucket-not-found':
        return (
          `Firebase Storage could not complete upload (${code}). Ensure Cloud Storage is initialized in Firebase Console and your network connection is active.`
        );
      case 'permission-denied':
        return `Firestore blocked this ${context} (permission-denied). Publish the updated firestore.rules in Firebase Console -> Firestore Database -> Rules.`;
      default:
        return err && err.message ? err.message : `Unexpected error during ${context}.`;
    }
  }

  // Lightbox Modal & Delete Modal
  const photoModal = document.getElementById('photo-modal');
  const photoModalImg = document.getElementById('photo-modal-img');
  const photoModalClose = document.getElementById('photo-modal-close');
  const deleteModal = document.getElementById('delete-modal');
  const deleteModalRef = document.getElementById('delete-modal-ref');
  const deleteModalCancel = document.getElementById('delete-modal-cancel');
  const deleteModalConfirm = document.getElementById('delete-modal-confirm');

  let lastFocusedEl = null;
  let pendingDeleteCallback = null;

  function openPhotoModal(imgSource) {
    if (!isValidImageSource(imgSource)) return;
    lastFocusedEl = document.activeElement;
    photoModalImg.src = imgSource;
    photoModal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    photoModalClose.focus();
  }

  function closePhotoModal() {
    photoModal.style.display = 'none';
    photoModalImg.removeAttribute('src');
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  photoModalClose.addEventListener('click', closePhotoModal);
  photoModal.addEventListener('click', (e) => {
    if (e.target === photoModal) closePhotoModal();
  });

  function openDeleteModal(complaintId, onConfirm) {
    lastFocusedEl = document.activeElement;
    deleteModalRef.textContent = complaintId;
    pendingDeleteCallback = onConfirm;
    deleteModalConfirm.disabled = false;
    deleteModalConfirm.textContent = 'Delete Complaint';
    deleteModal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    deleteModalCancel.focus();
  }

  function closeDeleteModal() {
    deleteModal.style.display = 'none';
    pendingDeleteCallback = null;
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  deleteModalCancel.addEventListener('click', closeDeleteModal);
  deleteModal.addEventListener('click', (e) => {
    if (e.target === deleteModal) closeDeleteModal();
  });

  deleteModalConfirm.addEventListener('click', async () => {
    if (!pendingDeleteCallback) return;
    const cb = pendingDeleteCallback;
    deleteModalConfirm.disabled = true;
    deleteModalConfirm.textContent = 'Deleting...';
    await cb();
    closeDeleteModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (photoModal.style.display === 'flex') closePhotoModal();
      if (deleteModal.style.display === 'flex') closeDeleteModal();
    }
  });

  // ==========================================
  // 4. Landing Page Real-Time Public Stats (/stats/public)
  // ==========================================
  const homeStatTotal = document.getElementById('home-stat-total');
  const homeStatPending = document.getElementById('home-stat-pending');
  const homeStatProgress = document.getElementById('home-stat-progress');
  const homeStatResolved = document.getElementById('home-stat-resolved');
  const homeStatsSyncText = document.getElementById('home-stats-sync-text');
  const homeStatsNote = document.getElementById('home-stats-note');

  const publicStatsRef = doc(db, 'stats', 'public');
  onSnapshot(
    publicStatsRef,
    (snap) => {
      if (snap.exists()) {
        const s = snap.data();
        animateCounter(homeStatTotal, s.total ?? 0);
        animateCounter(homeStatPending, s.pending ?? 0);
        animateCounter(homeStatProgress, s.inProgress ?? 0);
        animateCounter(homeStatResolved, s.resolved ?? 0);
        homeStatsSyncText.textContent = 'Live Firestore Sync';
        homeStatsNote.style.display = 'none';
      } else {
        homeStatTotal.textContent = '0';
        homeStatPending.textContent = '0';
        homeStatProgress.textContent = '0';
        homeStatResolved.textContent = '0';
        homeStatsSyncText.textContent = 'Awaiting Staff Sync';
        homeStatsNote.textContent = 'Public statistics initialize automatically the first time staff opens the Staff Portal.';
        homeStatsNote.style.display = 'block';
      }
    },
    (err) => {
      homeStatsSyncText.textContent = 'Rules Required';
      if (err && err.code === 'permission-denied') {
        homeStatsNote.textContent = 'Publish the updated firestore.rules in Firebase Console to enable live public statistics.';
        homeStatsNote.style.display = 'block';
      }
    }
  );

  // ==========================================
  // 5. Photo Compression (Canvas -> JPEG Blob + Preview)
  // ==========================================
  const photoDropzone = document.getElementById('photo-dropzone');
  const photoInput = document.getElementById('complaint-photo');
  const photoPlaceholder = document.getElementById('photo-placeholder');
  const photoPreviewContainer = document.getElementById('photo-preview-container');
  const photoPreviewImg = document.getElementById('photo-preview-img');
  const photoFileNameEl = document.getElementById('photo-file-name');
  const photoFileSizeEl = document.getElementById('photo-file-size');
  const photoViewBtn = document.getElementById('photo-view-btn');
  const photoReplaceBtn = document.getElementById('photo-replace-btn');
  const photoRemoveBtn = document.getElementById('photo-remove-btn');
  const uploadImageBtn = document.getElementById('upload-image-btn');
  const photoErrorEl = document.getElementById('photo-error');

  let selectedPhotoBlob = null;
  let selectedPhotoPreviewUrl = null;
  let isProcessingPhoto = false;

  function showPhotoError(msg) {
    photoErrorEl.textContent = msg;
    photoErrorEl.style.display = 'block';
  }

  function clearPhotoError() {
    photoErrorEl.textContent = '';
    photoErrorEl.style.display = 'none';
  }

  function resetPhotoSelection() {
    selectedPhotoBlob = null;
    selectedPhotoPreviewUrl = null;
    isProcessingPhoto = false;
    photoInput.value = '';
    photoPreviewImg.removeAttribute('src');
    photoFileNameEl.textContent = '';
    photoFileSizeEl.textContent = '';
    photoPreviewContainer.style.display = 'none';
    photoPlaceholder.style.display = 'flex';
    photoDropzone.classList.remove('has-photo');
    clearPhotoError();
  }

  function compressImageToBlob(file) {
    return new Promise((resolve, reject) => {
      const hasImageMime = file && file.type && file.type.startsWith('image/');
      const hasImageExt = file && file.name && /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name);
      if (!file || (file.type && !hasImageMime) || (!file.type && !hasImageExt)) {
        reject(new Error('Please select a valid image file (JPG, PNG, or WebP).'));
        return;
      }

      if (file.size > 15 * 1024 * 1024) {
        reject(new Error('Image file is too large (max 15 MB raw input).'));
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const img = new Image();

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Browser image processor unavailable.'));
            return;
          }

          let maxDim = 1280;
          let targetW = img.naturalWidth || img.width;
          let targetH = img.naturalHeight || img.height;

          if (targetW > maxDim || targetH > maxDim) {
            if (targetW >= targetH) {
              targetH = Math.round((targetH * maxDim) / targetW);
              targetW = maxDim;
            } else {
              targetW = Math.round((targetW * maxDim) / targetH);
              targetH = maxDim;
            }
          }

          canvas.width = Math.max(1, targetW);
          canvas.height = Math.max(1, targetH);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const previewDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Failed to compress image.'));
                return;
              }
              if (blob.size > 2 * 1024 * 1024) {
                reject(new Error('Compressed image still exceeds 2 MB Storage limit.'));
                return;
              }
              resolve({
                blob,
                previewDataUrl,
                approxKb: Math.max(1, Math.round(blob.size / 1024))
              });
            },
            'image/jpeg',
            0.8
          );
        } catch (_) {
          reject(new Error('Could not process this image. Please try JPG or PNG.'));
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Unsupported or corrupted image file. Please use JPG, PNG, or WebP.'));
      };

      img.src = objectUrl;
    });
  }

  async function handlePhotoSelected(file) {
    if (!file) return;
    clearPhotoError();
    isProcessingPhoto = true;

    try {
      const { blob, previewDataUrl, approxKb } = await compressImageToBlob(file);
      selectedPhotoBlob = blob;
      selectedPhotoPreviewUrl = previewDataUrl;
      photoPreviewImg.src = previewDataUrl;
      photoFileNameEl.textContent = file.name || 'complaint-photo.jpg';
      photoFileSizeEl.textContent = `Compressed • ${approxKb} KB JPEG ready for upload`;
      photoPlaceholder.style.display = 'none';
      photoPreviewContainer.style.display = 'flex';
      photoDropzone.classList.add('has-photo');
    } catch (err) {
      resetPhotoSelection();
      showPhotoError(err.message || 'Could not process image.');
    } finally {
      isProcessingPhoto = false;
    }
  }

  photoDropzone.addEventListener('click', (e) => {
    if (
      e.target === photoInput ||
      e.target.closest('#photo-remove-btn') ||
      e.target.closest('#photo-view-btn') ||
      e.target.closest('#photo-replace-btn') ||
      e.target.closest('#upload-image-btn') ||
      e.target === photoPreviewImg
    ) {
      return;
    }
    photoInput.click();
  });

  if (uploadImageBtn) {
    uploadImageBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      photoInput.click();
    });
  }

  if (photoReplaceBtn) {
    photoReplaceBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      photoInput.click();
    });
  }

  photoDropzone.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === photoDropzone) {
      e.preventDefault();
      photoInput.click();
    }
  });

  photoInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handlePhotoSelected(file);
  });

  photoDropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    photoDropzone.classList.add('drag-over');
  });

  photoDropzone.addEventListener('dragleave', () => {
    photoDropzone.classList.remove('drag-over');
  });

  photoDropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    photoDropzone.classList.remove('drag-over');
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handlePhotoSelected(file);
  });

  photoRemoveBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resetPhotoSelection();
  });

  photoViewBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (selectedPhotoPreviewUrl) openPhotoModal(selectedPhotoPreviewUrl);
  });

  photoPreviewImg.addEventListener('click', (e) => {
    e.stopPropagation();
    if (selectedPhotoPreviewUrl) openPhotoModal(selectedPhotoPreviewUrl);
  });

  // ==========================================
  // 6. Student Complaint Submission
  // ==========================================
  const complaintForm = document.getElementById('complaint-form');
  const hostelInput = document.getElementById('complaint-hostel');
  const roomInput = document.getElementById('complaint-room');
  const locationInput = document.getElementById('complaint-location');
  const descriptionInput = document.getElementById('complaint-description');
  const descriptionCounter = document.getElementById('description-counter');
  const submitBtn = document.getElementById('submit-btn');
  const submitSpinner = document.getElementById('submit-spinner');
  const submitBtnLabel = submitBtn.querySelector('.btn-label');
  const submitErrorNotice = document.getElementById('submission-error');

  const successCard = document.getElementById('submission-success');
  const referenceNumberDisplay = document.getElementById('reference-number');
  const copyRefBtn = document.getElementById('copy-ref-btn');
  const copyRefText = document.getElementById('copy-ref-text');
  const trackCreatedBtn = document.getElementById('track-created-btn');
  const submitAnotherBtn = document.getElementById('submit-another-btn');

  let lastCreatedReference = '';

  function showSubmitError(msg) {
    submitErrorNotice.textContent = msg;
    submitErrorNotice.style.display = 'block';
  }

  function clearSubmitError() {
    submitErrorNotice.textContent = '';
    submitErrorNotice.style.display = 'none';
  }

  descriptionInput.addEventListener('input', () => {
    descriptionCounter.textContent = `${descriptionInput.value.length} / 1500`;
  });

  async function allocateUniqueComplaintRef() {
    for (let attempt = 0; attempt < 3; attempt++) {
      const candidateId = generateEasyReferenceKey();
      const candidateRef = doc(db, 'complaints', candidateId);
      try {
        const snap = await getDoc(candidateRef);
        if (!snap.exists()) return candidateRef;
      } catch (_) {
        return candidateRef;
      }
    }
    return doc(collection(db, 'complaints'));
  }

  complaintForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearSubmitError();

    if (isProcessingPhoto) {
      showSubmitError('Please wait a moment while your image finishes compressing.');
      return;
    }

    const hostelName = hostelInput.value.trim();
    const roomNumber = roomInput.value.trim();
    const location = locationInput.value.trim();
    const checkedCategory = complaintForm.querySelector('input[name="issueType"]:checked');
    const issueType = checkedCategory ? checkedCategory.value : '';
    const checkedPriority = complaintForm.querySelector('input[name="priority"]:checked');
    const priority = checkedPriority ? checkedPriority.value : 'Medium';
    const description = descriptionInput.value.trim();

    if (hostelName.length < 2 || hostelName.length > 80) {
      showSubmitError('Please enter a Hostel Name (2 to 80 characters).');
      hostelInput.focus();
      return;
    }

    if (roomNumber.length < 1 || roomNumber.length > 40) {
      showSubmitError('Please enter a Room Number or floor area (1 to 40 characters).');
      roomInput.focus();
      return;
    }

    if (location.length < 2 || location.length > 120) {
      showSubmitError('Please provide specific location details (2 to 120 characters).');
      locationInput.focus();
      return;
    }

    if (!ALLOWED_CATEGORIES.includes(issueType)) {
      showSubmitError('Please choose a complaint category.');
      return;
    }

    if (!VALID_PRIORITIES.includes(priority)) {
      showSubmitError('Please select a valid priority level.');
      return;
    }

    if (description.length < 5 || description.length > 1500) {
      showSubmitError('Please enter a detailed description (5 to 1500 characters).');
      descriptionInput.focus();
      return;
    }

    submitBtn.disabled = true;
    submitSpinner.style.display = 'inline-block';
    submitBtnLabel.textContent = selectedPhotoBlob ? 'Uploading Photo & Saving...' : 'Submitting Complaint...';

    let uploadedPhotoPath = '';
    try {
      const newComplaintRef = await allocateUniqueComplaintRef();
      const trackingId = newComplaintRef.id;

      const payload = {
        hostelName,
        roomNumber,
        location,
        issueType,
        description,
        priority,
        isUrgent: priority === 'High' || priority === 'Emergency',
        status: 'Submitted',
        assignedOwner: '',
        expectedTime: '',
        staffRemarks: '',
        createdAt: serverTimestamp()
      };

      // Upload compressed image to Firebase Storage if attached
      if (selectedPhotoBlob) {
        uploadedPhotoPath = `complaints/${trackingId}/photo.jpg`;
        const fileRef = storageRef(storage, uploadedPhotoPath);
        await uploadBytes(fileRef, selectedPhotoBlob, { contentType: 'image/jpeg' });
        const downloadUrl = await getDownloadURL(fileRef);
        payload.photoUrl = downloadUrl;
        payload.photoPath = uploadedPhotoPath;
      }

      await setDoc(newComplaintRef, payload);

      // Increment public aggregate counters safely (best effort, never blocks complaint)
      try {
        await updateDoc(publicStatsRef, {
          total: increment(1),
          pending: increment(1),
          updatedAt: serverTimestamp()
        });
      } catch (_) {}

      lastCreatedReference = trackingId;
      referenceNumberDisplay.textContent = trackingId;
      complaintForm.style.display = 'none';
      successCard.style.display = 'block';

      complaintForm.reset();
      const defaultPriorityRadio = complaintForm.querySelector('input[name="priority"][value="Medium"]');
      if (defaultPriorityRadio) defaultPriorityRadio.checked = true;
      descriptionCounter.textContent = '0 / 1500';
      resetPhotoSelection();

      showToast(`Complaint submitted! Tracking ID: ${trackingId}`, 'success');
    } catch (err) {
      console.error('Complaint submission error:', err);
      // Roll back Storage upload if Firestore setDoc failed afterwards
      if (uploadedPhotoPath && err && !String(err.code || '').startsWith('storage/')) {
        try {
          await deleteObject(storageRef(storage, uploadedPhotoPath));
        } catch (_) {}
      }
      const msg = formatFirebaseError(err, 'complaint submission');
      showSubmitError(msg);
      showToast('Complaint submission failed.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitSpinner.style.display = 'none';
      submitBtnLabel.textContent = 'Submit Complaint';
    }
  });

  copyRefBtn.addEventListener('click', () => {
    copyTextWithFeedback(lastCreatedReference, copyRefText, 'Copy ID');
  });

  trackCreatedBtn.addEventListener('click', () => {
    if (!lastCreatedReference) return;
    navigateTo('track');
    trackReferenceInput.value = lastCreatedReference;
    startLiveTracking(lastCreatedReference);
  });

  submitAnotherBtn.addEventListener('click', () => {
    clearSubmitError();
    successCard.style.display = 'none';
    complaintForm.style.display = 'block';
    hostelInput.focus();
  });

  // ==========================================
  // 7. Smart Real-Time Complaint Tracking (onSnapshot)
  // ==========================================
  const trackForm = document.getElementById('track-form');
  const trackReferenceInput = document.getElementById('track-reference');
  const trackBtn = document.getElementById('track-btn');
  const trackError = document.getElementById('track-error');
  const trackSkeleton = document.getElementById('track-skeleton');
  const trackResult = document.getElementById('track-result');
  const trackLivePill = document.getElementById('track-live-pill');

  const resultId = document.getElementById('result-id');
  const copyTrackIdBtn = document.getElementById('copy-track-id-btn');
  const copyTrackIdText = document.getElementById('copy-track-id-text');
  const resultPriorityBadge = document.getElementById('result-priority-badge');
  const resultStatus = document.getElementById('result-status');
  const timelineProgressFill = document.getElementById('timeline-progress-fill');
  const stepperSteps = document.querySelectorAll('.status-stepper .step');

  const resultCategory = document.getElementById('result-category');
  const resultSubmittedAt = document.getElementById('result-submitted-at');
  const resultOwner = document.getElementById('result-owner');
  const resultExpected = document.getElementById('result-expected');
  const resultHostelRoom = document.getElementById('result-hostel-room');
  const resultLocation = document.getElementById('result-location');
  const resultDescription = document.getElementById('result-description');
  const resultRemarksBlock = document.getElementById('result-remarks-block');
  const resultRemarks = document.getElementById('result-remarks');
  const resultPhotoBlock = document.getElementById('result-photo-block');
  const resultPhotoBtn = document.getElementById('result-photo-btn');
  const resultPhotoImg = document.getElementById('result-photo-img');

  let trackUnsubscribe = null;
  let currentTrackedId = '';
  let currentTrackedPhoto = '';

  function showTrackError(msg) {
    trackError.textContent = msg;
    trackError.style.display = 'block';
    trackResult.style.display = 'none';
    trackLivePill.style.display = 'none';
  }

  function clearTrackError() {
    trackError.textContent = '';
    trackError.style.display = 'none';
  }

  function updateTimeline(statusValue) {
    const normalized = normalizeStatusForDisplay(statusValue);
    const idx = Math.max(0, VALID_STATUSES.indexOf(normalized));
    const fillPercent = (idx / (VALID_STATUSES.length - 1)) * 100;
    timelineProgressFill.style.width = `${fillPercent}%`;

    stepperSteps.forEach((stepEl, i) => {
      stepEl.classList.remove('completed', 'current');
      if (i < idx) {
        stepEl.classList.add('completed');
      } else if (i === idx) {
        stepEl.classList.add(normalized === 'Resolved' ? 'completed' : 'current');
      }
    });
  }

  function renderTrackedComplaint(docSnap) {
    const data = docSnap.data();
    currentTrackedId = docSnap.id;

    const statusValue = normalizeStatusForDisplay(data.status);
    const priority = getComplaintPriority(data);

    resultId.textContent = docSnap.id;
    resultStatus.textContent = statusValue;
    resultStatus.className = `status-badge ${statusToClass(statusValue)}`;
    resultPriorityBadge.textContent = `${priority} Priority`;
    resultPriorityBadge.className = `priority-badge ${priorityToClass(priority)}`;

    updateTimeline(statusValue);

    resultCategory.textContent = data.issueType || 'Other';
    resultSubmittedAt.textContent = formatTimestamp(data.createdAt);
    resultOwner.textContent = data.assignedOwner && data.assignedOwner.trim()
      ? data.assignedOwner
      : 'Awaiting assignment';
    resultExpected.textContent = data.expectedTime && data.expectedTime.trim()
      ? data.expectedTime
      : 'Pending review';

    const hostelPart = data.hostelName ? data.hostelName.trim() : '';
    const roomPart = data.roomNumber ? `Room ${data.roomNumber.trim()}` : '';
    resultHostelRoom.textContent = [hostelPart, roomPart].filter(Boolean).join(' • ') || '—';
    resultLocation.textContent = data.location || '—';
    resultDescription.textContent = data.description || '—';

    if (data.staffRemarks && data.staffRemarks.trim()) {
      resultRemarks.textContent = data.staffRemarks;
      resultRemarksBlock.style.display = 'block';
    } else {
      resultRemarks.textContent = '';
      resultRemarksBlock.style.display = 'none';
    }

    const mediaSrc = isValidImageSource(data.photoUrl)
      ? data.photoUrl
      : isValidImageSource(data.photoData)
        ? data.photoData
        : '';

    if (mediaSrc) {
      currentTrackedPhoto = mediaSrc;
      resultPhotoImg.src = mediaSrc;
      resultPhotoBlock.style.display = 'block';
    } else {
      currentTrackedPhoto = '';
      resultPhotoImg.removeAttribute('src');
      resultPhotoBlock.style.display = 'none';
    }

    trackResult.style.display = 'block';
    trackLivePill.style.display = 'inline-flex';
  }

  function startLiveTracking(rawReference) {
    clearTrackError();
    if (trackUnsubscribe) {
      trackUnsubscribe();
      trackUnsubscribe = null;
    }

    const normalizedId = normalizeReferenceInput(rawReference);
    if (!normalizedId) {
      showTrackError('Please enter a complaint tracking ID.');
      return;
    }

    if (normalizedId !== rawReference.trim()) {
      trackReferenceInput.value = normalizedId;
    }

    trackResult.style.display = 'none';
    trackLivePill.style.display = 'none';
    trackSkeleton.style.display = 'block';
    trackBtn.disabled = true;

    const complaintDocRef = doc(db, 'complaints', normalizedId);
    trackUnsubscribe = onSnapshot(
      complaintDocRef,
      (docSnap) => {
        trackSkeleton.style.display = 'none';
        trackBtn.disabled = false;

        if (!docSnap.exists()) {
          showTrackError(`No complaint found with tracking ID "${normalizedId}". Please check the ID and try again.`);
          return;
        }
        clearTrackError();
        renderTrackedComplaint(docSnap);
      },
      (err) => {
        trackSkeleton.style.display = 'none';
        trackBtn.disabled = false;
        console.error('Live tracking error:', err);
        showTrackError(formatFirebaseError(err, 'complaint tracking'));
      }
    );
  }

  trackForm.addEventListener('submit', (e) => {
    e.preventDefault();
    startLiveTracking(trackReferenceInput.value);
  });

  copyTrackIdBtn.addEventListener('click', () => {
    copyTextWithFeedback(currentTrackedId, copyTrackIdText, 'Copy');
  });

  resultPhotoBtn.addEventListener('click', () => {
    if (currentTrackedPhoto) openPhotoModal(currentTrackedPhoto);
  });

  // ==========================================
  // 8. Staff Admin Dashboard (Auth + Live Queue + Charts + Filters)
  // ==========================================
  const staffLoginView = document.getElementById('staff-login-view');
  const staffLoginForm = document.getElementById('staff-login-form');
  const staffEmailInput = document.getElementById('staff-email');
  const staffPasswordInput = document.getElementById('staff-password');
  const togglePasswordBtn = document.getElementById('toggle-password-btn');
  const staffLoginBtn = document.getElementById('staff-login-btn');
  const staffLoginSpinner = document.getElementById('staff-login-spinner');
  const staffLoginBtnLabel = staffLoginBtn.querySelector('.btn-label');
  const staffLoginError = document.getElementById('staff-login-error');

  const staffDashboardView = document.getElementById('staff-dashboard-view');
  const staffUserEmail = document.getElementById('staff-user-email');
  const staffLogoutBtn = document.getElementById('staff-logout-btn');
  const staffQueueLoading = document.getElementById('staff-queue-loading');
  const staffQueueEmpty = document.getElementById('staff-queue-empty');
  const staffQueueError = document.getElementById('staff-queue-error');
  const staffQueueList = document.getElementById('staff-queue-list');

  const statTotalEl = document.getElementById('stat-total');
  const statPendingEl = document.getElementById('stat-pending');
  const statProgressEl = document.getElementById('stat-progress');
  const statResolvedEl = document.getElementById('stat-resolved');

  const statusDonutSvg = document.getElementById('status-donut-svg');
  const statusDonutLegend = document.getElementById('status-donut-legend');
  const categoryBarChart = document.getElementById('category-bar-chart');
  const chartTooltip = document.getElementById('chart-tooltip');

  const recentStripCard = document.getElementById('recent-strip-card');
  const recentStripList = document.getElementById('recent-complaints-strip');

  const staffSearchInput = document.getElementById('staff-search');
  const staffSearchBtn = document.getElementById('staff-search-btn');
  const staffSearchClearBtn = document.getElementById('staff-search-clear');
  const filterCategorySelect = document.getElementById('filter-category');
  const filterStatusSelect = document.getElementById('filter-status');
  const filterDateSelect = document.getElementById('filter-date');
  const filterPrioritySelect = document.getElementById('filter-priority');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');
  const queueFilterCount = document.getElementById('queue-filter-count');

  let staffUnsubscribe = null;
  let staffQueueData = [];

  function showStaffLoginError(msg) {
    staffLoginError.textContent = msg;
    staffLoginError.style.display = 'block';
  }

  function clearStaffLoginError() {
    staffLoginError.textContent = '';
    staffLoginError.style.display = 'none';
  }

  function showStaffQueueError(msg) {
    staffQueueError.textContent = msg;
    staffQueueError.style.display = 'block';
  }

  function clearStaffQueueError() {
    staffQueueError.textContent = '';
    staffQueueError.style.display = 'none';
  }

  togglePasswordBtn.addEventListener('click', () => {
    const isPassword = staffPasswordInput.type === 'password';
    staffPasswordInput.type = isPassword ? 'text' : 'password';
    togglePasswordBtn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
    togglePasswordBtn.querySelector('.eye-open').style.display = isPassword ? 'none' : 'block';
    togglePasswordBtn.querySelector('.eye-closed').style.display = isPassword ? 'block' : 'none';
  });

  staffLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearStaffLoginError();

    const email = staffEmailInput.value.trim();
    const password = staffPasswordInput.value;

    if (!email || !password) {
      showStaffLoginError('Please enter both staff email and password.');
      return;
    }

    staffLoginBtn.disabled = true;
    staffLoginSpinner.style.display = 'inline-block';
    staffLoginBtnLabel.textContent = 'Signing In...';

    try {
      await signInWithEmailAndPassword(auth, email, password);
      staffLoginForm.reset();
      showToast('Signed into Staff Admin Portal.', 'success');
    } catch (err) {
      console.error('Staff sign-in error:', err);
      showStaffLoginError(formatFirebaseError(err, 'staff sign-in'));
      showToast('Staff sign-in failed.', 'error');
    } finally {
      staffLoginBtn.disabled = false;
      staffLoginSpinner.style.display = 'none';
      staffLoginBtnLabel.textContent = 'Staff Login';
    }
  });

  staffLogoutBtn.addEventListener('click', async () => {
    try {
      await signOut(auth);
      showToast('Signed out of Staff Portal.', 'info');
    } catch (err) {
      console.error('Sign-out error:', err);
      showToast('Could not sign out cleanly.', 'error');
    }
  });

  // Sync live public aggregate counters (/stats/public) when staff loads/updates queue
  async function syncPublicStatsFromQueue(complaints) {
    const total = complaints.length;
    const pending = complaints.filter((c) => {
      const s = normalizeStatusForDisplay(c.status);
      return s === 'Submitted' || s === 'Pending';
    }).length;
    const inProgress = complaints.filter((c) => normalizeStatusForDisplay(c.status) === 'In Progress').length;
    const resolved = complaints.filter((c) => normalizeStatusForDisplay(c.status) === 'Resolved').length;

    try {
      await setDoc(publicStatsRef, {
        total,
        pending,
        inProgress,
        resolved,
        updatedAt: serverTimestamp()
      });
    } catch (_) {
      // Silently ignore if /stats/public rule hasn't been published yet
    }

    return { total, pending, inProgress, resolved };
  }

  function showTooltip(e, text) {
    chartTooltip.textContent = text;
    chartTooltip.style.display = 'block';
    chartTooltip.style.left = `${Math.min(window.innerWidth - 190, e.clientX + 12)}px`;
    chartTooltip.style.top = `${Math.max(12, e.clientY - 34)}px`;
  }

  function hideTooltip() {
    chartTooltip.style.display = 'none';
  }

  function renderAnalyticsCharts(complaints) {
    const countsByStatus = {
      Submitted: 0,
      Pending: 0,
      'In Progress': 0,
      Resolved: 0
    };
    const countsByCategory = {};
    ALLOWED_CATEGORIES.forEach((cat) => { countsByCategory[cat] = 0; });

    complaints.forEach((c) => {
      const status = normalizeStatusForDisplay(c.status);
      countsByStatus[status] = (countsByStatus[status] || 0) + 1;

      const rawCat = c.issueType || 'Other';
      const mappedCat = rawCat === 'Electrical'
        ? 'Electricity'
        : ALLOWED_CATEGORIES.includes(rawCat)
          ? rawCat
          : 'Other';
      countsByCategory[mappedCat] = (countsByCategory[mappedCat] || 0) + 1;
    });

    // 1. Donut Chart SVG
    const total = complaints.length;
    const segments = [
      { key: 'Submitted', color: '#3b82f6', count: countsByStatus.Submitted },
      { key: 'Pending', color: '#f59e0b', count: countsByStatus.Pending },
      { key: 'In Progress', color: '#22d3ee', count: countsByStatus['In Progress'] },
      { key: 'Resolved', color: '#10b981', count: countsByStatus.Resolved }
    ];

    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    statusDonutSvg.innerHTML = '';
    const bgCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    bgCircle.setAttribute('cx', '90');
    bgCircle.setAttribute('cy', '90');
    bgCircle.setAttribute('r', String(radius));
    bgCircle.setAttribute('fill', 'none');
    bgCircle.setAttribute('stroke', 'rgba(148, 163, 184, 0.16)');
    bgCircle.setAttribute('stroke-width', '20');
    statusDonutSvg.appendChild(bgCircle);

    if (total > 0) {
      segments.forEach((seg) => {
        if (seg.count <= 0) return;
        const fraction = seg.count / total;
        const dash = fraction * circumference;

        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', '90');
        circle.setAttribute('cy', '90');
        circle.setAttribute('r', String(radius));
        circle.setAttribute('fill', 'none');
        circle.setAttribute('stroke', seg.color);
        circle.setAttribute('stroke-width', '20');
        circle.setAttribute('stroke-dasharray', `${dash} ${circumference}`);
        circle.setAttribute('stroke-dashoffset', String(-offset));
        circle.setAttribute('transform', 'rotate(-90 90 90)');
        circle.classList.add('donut-segment');

        const pct = Math.round(fraction * 100);
        circle.addEventListener('mousemove', (e) => showTooltip(e, `${seg.key}: ${seg.count} (${pct}%)`));
        circle.addEventListener('mouseleave', hideTooltip);
        circle.addEventListener('click', () => {
          filterStatusSelect.value = seg.key;
          applyFiltersAndRender();
        });

        statusDonutSvg.appendChild(circle);
        offset += dash;
      });
    }

    const centerText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    centerText.setAttribute('x', '90');
    centerText.setAttribute('y', '88');
    centerText.setAttribute('text-anchor', 'middle');
    centerText.classList.add('donut-center-num');
    centerText.textContent = String(total);
    statusDonutSvg.appendChild(centerText);

    const centerSub = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    centerSub.setAttribute('x', '90');
    centerSub.setAttribute('y', '106');
    centerSub.setAttribute('text-anchor', 'middle');
    centerSub.classList.add('donut-center-label');
    centerSub.textContent = 'Total';
    statusDonutSvg.appendChild(centerSub);

    statusDonutLegend.innerHTML = '';
    segments.forEach((seg) => {
      const row = document.createElement('div');
      row.className = 'legend-item';
      row.style.cursor = 'pointer';
      row.innerHTML = `
        <span class="legend-left">
          <span class="legend-dot" style="background:${seg.color}"></span>
          <span>${escapeHtml(seg.key)}</span>
        </span>
        <strong>${seg.count}</strong>
      `;
      row.addEventListener('click', () => {
        filterStatusSelect.value = filterStatusSelect.value === seg.key ? 'all' : seg.key;
        applyFiltersAndRender();
      });
      statusDonutLegend.appendChild(row);
    });

    // 2. Category Bar Chart
    const maxCatCount = Math.max(1, ...Object.values(countsByCategory));
    categoryBarChart.innerHTML = '';

    ALLOWED_CATEGORIES.forEach((cat) => {
      const count = countsByCategory[cat] || 0;
      const pctOfMax = (count / maxCatCount) * 100;
      const pctOfTotal = total > 0 ? Math.round((count / total) * 100) : 0;

      const row = document.createElement('div');
      row.className = 'bar-row';
      row.innerHTML = `
        <span class="bar-label">${escapeHtml(cat)}</span>
        <div class="bar-track">
          <div class="bar-fill" style="width: ${pctOfMax}%"></div>
        </div>
        <span class="bar-count">${count}</span>
      `;

      row.addEventListener('mousemove', (e) => showTooltip(e, `${cat}: ${count} (${pctOfTotal}%)`));
      row.addEventListener('mouseleave', hideTooltip);
      row.addEventListener('click', () => {
        filterCategorySelect.value = filterCategorySelect.value === cat ? 'all' : cat;
        applyFiltersAndRender();
      });

      categoryBarChart.appendChild(row);
    });
  }

  function renderRecentComplaintsStrip(complaints) {
    const byNewest = [...complaints].sort((a, b) => {
      const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
      const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
      return tB - tA;
    });

    const recent = byNewest.slice(0, 3);
    if (recent.length === 0) {
      recentStripCard.style.display = 'none';
      return;
    }

    recentStripCard.style.display = 'block';
    recentStripList.innerHTML = '';

    recent.forEach((item) => {
      const status = normalizeStatusForDisplay(item.status);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'recent-chip';
      chip.innerHTML = `
        <div class="recent-chip-top">
          <span class="recent-chip-id">${escapeHtml(item.id)}</span>
          <span class="status-badge ${statusToClass(status)}">${escapeHtml(status)}</span>
        </div>
        <div class="recent-chip-loc">${escapeHtml(item.hostelName ? `${item.hostelName} • ${item.location}` : item.location || '—')}</div>
      `;
      chip.addEventListener('click', () => {
        // Clear filters if target isn't visible, then scroll to card
        let targetEl = document.getElementById(`queue-item-${item.id}`);
        if (!targetEl) {
          resetAllFilters();
          targetEl = document.getElementById(`queue-item-${item.id}`);
        }
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
          targetEl.style.boxShadow = '0 0 0 3px var(--accent-ring)';
          setTimeout(() => { targetEl.style.boxShadow = ''; }, 1600);
        }
      });
      recentStripList.appendChild(chip);
    });
  }

  function matchesDateFilter(createdAt, filterValue) {
    if (filterValue === 'all') return true;
    if (!createdAt || typeof createdAt.toMillis !== 'function') return false;
    const ts = createdAt.toMillis();
    const now = Date.now();
    if (filterValue === 'today') {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      return ts >= startOfDay.getTime();
    }
    if (filterValue === '7d') return ts >= now - 7 * 24 * 60 * 60 * 1000;
    if (filterValue === '30d') return ts >= now - 30 * 24 * 60 * 60 * 1000;
    return true;
  }

  function applyFiltersAndRender() {
    const query = staffSearchInput.value.trim().toLowerCase();
    const categoryFilter = filterCategorySelect.value;
    const statusFilter = filterStatusSelect.value;
    const dateFilter = filterDateSelect.value;
    const priorityFilter = filterPrioritySelect.value;

    const filtered = staffQueueData.filter((c) => {
      const displayStatus = normalizeStatusForDisplay(c.status);
      const priority = getComplaintPriority(c);
      const rawCat = c.issueType || 'Other';

      if (categoryFilter !== 'all') {
        const matchesCat = rawCat === categoryFilter ||
          (categoryFilter === 'Electricity' && rawCat === 'Electrical') ||
          (categoryFilter === 'Other' && LEGACY_CATEGORIES.includes(rawCat) && rawCat !== 'Electrical');
        if (!matchesCat) return false;
      }

      if (statusFilter !== 'all' && displayStatus !== statusFilter) return false;
      if (priorityFilter !== 'all' && priority !== priorityFilter) return false;
      if (!matchesDateFilter(c.createdAt, dateFilter)) return false;

      if (query) {
        const haystack = [
          c.id,
          c.hostelName,
          c.roomNumber,
          c.location,
          c.issueType,
          c.description,
          c.assignedOwner,
          c.staffRemarks
        ].filter(Boolean).join(' ').toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    // Sort: unresolved higher-priority first, then newest createdAt
    filtered.sort((a, b) => {
      const aResolved = normalizeStatusForDisplay(a.status) === 'Resolved' ? 1 : 0;
      const bResolved = normalizeStatusForDisplay(b.status) === 'Resolved' ? 1 : 0;
      if (aResolved !== bResolved) return aResolved - bResolved;

      const pDiff = priorityWeight(getComplaintPriority(b)) - priorityWeight(getComplaintPriority(a));
      if (pDiff !== 0) return pDiff;

      const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
      const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
      return tB - tA;
    });

    queueFilterCount.textContent = `Showing ${filtered.length} of ${staffQueueData.length} complaint${staffQueueData.length === 1 ? '' : 's'}`;
    staffQueueList.innerHTML = '';

    if (filtered.length === 0) {
      staffQueueEmpty.style.display = 'block';
    } else {
      staffQueueEmpty.style.display = 'none';
      filtered.forEach((item) => {
        staffQueueList.appendChild(createQueueItemElement(item));
      });
    }
  }

  function resetAllFilters() {
    staffSearchInput.value = '';
    filterCategorySelect.value = 'all';
    filterStatusSelect.value = 'all';
    filterDateSelect.value = 'all';
    filterPrioritySelect.value = 'all';
    applyFiltersAndRender();
  }

  staffSearchInput.addEventListener('input', applyFiltersAndRender);
  staffSearchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyFiltersAndRender();
    }
  });
  staffSearchBtn.addEventListener('click', applyFiltersAndRender);
  staffSearchClearBtn.addEventListener('click', () => {
    staffSearchInput.value = '';
    applyFiltersAndRender();
    staffSearchInput.focus();
  });
  filterCategorySelect.addEventListener('change', applyFiltersAndRender);
  filterStatusSelect.addEventListener('change', applyFiltersAndRender);
  filterDateSelect.addEventListener('change', applyFiltersAndRender);
  filterPrioritySelect.addEventListener('change', applyFiltersAndRender);
  resetFiltersBtn.addEventListener('click', resetAllFilters);

  function startStaffQueueListener() {
    clearStaffQueueError();
    if (staffUnsubscribe) {
      staffUnsubscribe();
      staffUnsubscribe = null;
    }

    staffQueueLoading.style.display = 'flex';
    staffQueueEmpty.style.display = 'none';
    staffQueueList.innerHTML = '';

    const complaintsCol = collection(db, 'complaints');
    staffUnsubscribe = onSnapshot(
      complaintsCol,
      async (snapshot) => {
        staffQueueLoading.style.display = 'none';

        const list = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() });
        });
        staffQueueData = list;

        const counts = await syncPublicStatsFromQueue(staffQueueData);
        animateCounter(statTotalEl, counts.total);
        animateCounter(statPendingEl, counts.pending);
        animateCounter(statProgressEl, counts.inProgress);
        animateCounter(statResolvedEl, counts.resolved);

        renderAnalyticsCharts(staffQueueData);
        renderRecentComplaintsStrip(staffQueueData);
        applyFiltersAndRender();
      },
      (err) => {
        staffQueueLoading.style.display = 'none';
        console.error('Staff queue real-time listener error:', err);
        showStaffQueueError(formatFirebaseError(err, 'loading staff queue'));
      }
    );
  }

  function createQueueItemElement(complaint) {
    const card = document.createElement('div');
    const priority = getComplaintPriority(complaint);
    const isUrgentVisual = priority === 'Emergency' || priority === 'High' || Boolean(complaint.isUrgent);

    card.className = `glass-card queue-item ${isUrgentVisual ? 'urgent-card' : ''}`;
    card.id = `queue-item-${complaint.id}`;

    const currentStatus = normalizeStatusForDisplay(complaint.status);
    const currentOwner = complaint.assignedOwner || '';
    const currentExpected = complaint.expectedTime || '';
    const currentRemarks = complaint.staffRemarks || '';
    const createdLabel = formatTimestamp(complaint.createdAt);

    const hostelText = complaint.hostelName ? complaint.hostelName : '';
    const roomText = complaint.roomNumber ? `Room ${complaint.roomNumber}` : '';
    const locationSummary = [hostelText, roomText, complaint.location].filter(Boolean).join(' • ') || '—';

    card.innerHTML = `
      <div class="queue-item-header">
        <div class="queue-ref-group">
          <span class="queue-ref">${escapeHtml(complaint.id)}</span>
          <button type="button" class="icon-copy-btn queue-copy-btn" aria-label="Copy reference ${escapeHtml(complaint.id)}">
            <span>Copy</span>
          </button>
          <span class="queue-time">&bull; ${escapeHtml(createdLabel)}</span>
        </div>
        <div class="queue-header-actions">
          <span class="priority-badge ${priorityToClass(priority)}">${escapeHtml(priority)}</span>
          <span class="status-badge ${statusToClass(currentStatus)} queue-status-pill">${escapeHtml(currentStatus)}</span>
          <button type="button" class="delete-btn" aria-label="Delete complaint" title="Delete complaint">
            <svg class="trash-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
            <span>Delete</span>
          </button>
        </div>
      </div>

      <div class="queue-meta-pills">
        <span class="meta-pill"><strong>Location:</strong> ${escapeHtml(locationSummary)}</span>
        <span class="meta-pill"><strong>Category:</strong> ${escapeHtml(complaint.issueType || 'Other')}</span>
      </div>

      <div class="queue-desc">${escapeHtml(complaint.description || '—')}</div>
      <div class="queue-photo-slot"></div>

      <form class="queue-update-form" novalidate>
        <div class="queue-field">
          <label for="owner-${escapeHtml(complaint.id)}">Assign Technician</label>
          <input
            type="text"
            id="owner-${escapeHtml(complaint.id)}"
            name="assignedOwner"
            placeholder="Technician / Staff name"
            maxlength="100"
            value="${escapeHtml(currentOwner)}"
          >
        </div>

        <div class="queue-field">
          <label for="status-${escapeHtml(complaint.id)}">Status</label>
          <select id="status-${escapeHtml(complaint.id)}" name="status">
            ${VALID_STATUSES.map((s) => `
              <option value="${s}" ${s === currentStatus ? 'selected' : ''}>${s}</option>
            `).join('')}
          </select>
        </div>

        <div class="queue-field">
          <label for="expected-${escapeHtml(complaint.id)}">Estimated Resolution Time</label>
          <input
            type="text"
            id="expected-${escapeHtml(complaint.id)}"
            name="expectedTime"
            placeholder="e.g., Today 5:00 PM"
            maxlength="100"
            value="${escapeHtml(currentExpected)}"
          >
        </div>

        <div class="queue-field full-width">
          <label for="remarks-${escapeHtml(complaint.id)}">Staff Remarks</label>
          <input
            type="text"
            id="remarks-${escapeHtml(complaint.id)}"
            name="staffRemarks"
            placeholder="Notes for student or technician (max 500 chars)..."
            maxlength="500"
            value="${escapeHtml(currentRemarks)}"
          >
        </div>

        <div class="queue-field full-width">
          <div class="queue-actions-row">
            <button type="button" class="secondary-btn btn-sm inline-action-btn assign-tech-btn">Assign Technician</button>
            <button type="button" class="secondary-btn btn-sm inline-action-btn update-status-btn">Update Status</button>
            <button type="submit" class="update-btn">Save All Changes</button>
          </div>
        </div>
      </form>
    `;

    // Safe DOM photo thumbnail rendering
    const photoSlot = card.querySelector('.queue-photo-slot');
    const mediaSrc = isValidImageSource(complaint.photoUrl)
      ? complaint.photoUrl
      : isValidImageSource(complaint.photoData)
        ? complaint.photoData
        : '';

    if (mediaSrc) {
      const wrap = document.createElement('div');
      wrap.className = 'queue-photo-wrap';

      const thumbBtn = document.createElement('button');
      thumbBtn.type = 'button';
      thumbBtn.className = 'photo-thumb-btn';
      thumbBtn.setAttribute('aria-label', 'View attached complaint photo');

      const img = document.createElement('img');
      img.className = 'attached-photo-thumb';
      img.alt = 'Complaint issue attachment';
      img.loading = 'lazy';
      img.src = mediaSrc;

      const hint = document.createElement('span');
      hint.className = 'photo-zoom-hint';
      hint.textContent = 'Click to enlarge photo';

      thumbBtn.appendChild(img);
      thumbBtn.appendChild(hint);
      thumbBtn.addEventListener('click', () => openPhotoModal(mediaSrc));
      wrap.appendChild(thumbBtn);
      photoSlot.appendChild(wrap);
    }

    const copyBtn = card.querySelector('.queue-copy-btn');
    const copyLabel = copyBtn.querySelector('span');
    copyBtn.addEventListener('click', () => copyTextWithFeedback(complaint.id, copyLabel, 'Copy'));

    const form = card.querySelector('.queue-update-form');
    const ownerInput = form.querySelector('input[name="assignedOwner"]');
    const statusSelect = form.querySelector('select[name="status"]');
    const expectedInput = form.querySelector('input[name="expectedTime"]');
    const remarksInput = form.querySelector('input[name="staffRemarks"]');
    const assignTechBtn = form.querySelector('.assign-tech-btn');
    const updateStatusBtn = form.querySelector('.update-status-btn');
    const updateBtn = form.querySelector('.update-btn');
    const deleteBtn = card.querySelector('.delete-btn');

    async function persistComplaintUpdate(fields, btnEl, loadingLabel, defaultLabel, successMessage) {
      btnEl.disabled = true;
      btnEl.textContent = loadingLabel;
      try {
        await updateDoc(doc(db, 'complaints', complaint.id), {
          ...fields,
          updatedAt: serverTimestamp()
        });
        showToast(successMessage, 'success');
      } catch (err) {
        console.error('Staff update error:', err);
        showToast(formatFirebaseError(err, 'updating complaint'), 'error');
      } finally {
        btnEl.disabled = false;
        btnEl.textContent = defaultLabel;
      }
    }

    assignTechBtn.addEventListener('click', () => {
      const newOwner = ownerInput.value.trim();
      if (!newOwner) {
        showToast('Enter a technician name before assigning.', 'error');
        ownerInput.focus();
        return;
      }
      if (newOwner.length > 100) {
        showToast('Technician name must be 100 characters or fewer.', 'error');
        return;
      }
      persistComplaintUpdate(
        { assignedOwner: newOwner },
        assignTechBtn,
        'Assigning...',
        'Assign Technician',
        `Assigned ${newOwner} to ${complaint.id}.`
      );
    });

    updateStatusBtn.addEventListener('click', () => {
      const newStatus = statusSelect.value;
      if (!ALL_STORED_STATUSES.includes(newStatus)) {
        showToast('Please select a valid status.', 'error');
        return;
      }
      persistComplaintUpdate(
        { status: newStatus },
        updateStatusBtn,
        'Updating...',
        'Update Status',
        `Status for ${complaint.id} updated to ${newStatus}.`
      );
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const newOwner = ownerInput.value.trim();
      const newStatus = statusSelect.value;
      const newExpected = expectedInput.value.trim();
      const newRemarks = remarksInput.value.trim();

      if (!ALL_STORED_STATUSES.includes(newStatus)) {
        showToast('Please select a valid status.', 'error');
        return;
      }

      if (newOwner.length > 100 || newExpected.length > 100 || newRemarks.length > 500) {
        showToast('Assigned owner/ETA must be <= 100 chars and remarks <= 500 chars.', 'error');
        return;
      }

      persistComplaintUpdate(
        {
          assignedOwner: newOwner,
          status: newStatus,
          expectedTime: newExpected,
          staffRemarks: newRemarks
        },
        updateBtn,
        'Saving...',
        'Save All Changes',
        `Saved all changes for ${complaint.id} (${newStatus}).`
      );
    });

    deleteBtn.addEventListener('click', () => {
      openDeleteModal(complaint.id, async () => {
        deleteBtn.disabled = true;
        try {
          if (complaint.photoPath) {
            try {
              await deleteObject(storageRef(storage, complaint.photoPath));
            } catch (storageErr) {
              if (storageErr && storageErr.code !== 'storage/object-not-found') {
                console.warn('Storage delete warning:', storageErr);
              }
            }
          }
          await deleteDoc(doc(db, 'complaints', complaint.id));
          showToast(`Deleted complaint ${complaint.id}.`, 'success');
        } catch (err) {
          console.error('Delete complaint error:', err);
          deleteBtn.disabled = false;
          showToast(formatFirebaseError(err, 'deleting complaint'), 'error');
        }
      });
    });

    return card;
  }

  onAuthStateChanged(auth, (user) => {
    if (user) {
      staffLoginView.style.display = 'none';
      staffDashboardView.style.display = 'block';
      staffUserEmail.textContent = user.email || user.uid;
      startStaffQueueListener();
    } else {
      if (staffUnsubscribe) {
        staffUnsubscribe();
        staffUnsubscribe = null;
      }
      staffLoginView.style.display = 'block';
      staffDashboardView.style.display = 'none';
      staffUserEmail.textContent = '';
      staffQueueList.innerHTML = '';
      staffQueueData = [];
      clearStaffLoginError();
      clearStaffQueueError();
    }
  });
});
