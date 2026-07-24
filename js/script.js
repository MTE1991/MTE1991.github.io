(function(){
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 3D background (Three.js), animated by scroll ---------- */
  if (window.THREE) {
    var canvas = document.getElementById('bg3d');
    var renderer = new THREE.WebGLRenderer({canvas: canvas, alpha: true, antialias: true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
    camera.position.z = 14;

    // Point grid: a plane of dots, like a scanner's sensor lattice
    var COLS = 46, ROWS = 26, GAP = 0.85;
    var count = COLS * ROWS;
    var positions = new Float32Array(count * 3);
    var i = 0;
    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        positions[i++] = (x - COLS / 2) * GAP;
        positions[i++] = (y - ROWS / 2) * GAP;
        positions[i++] = 0;
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    var mat = new THREE.PointsMaterial({
      color: 0x2740D6, size: 0.07, transparent: true, opacity: 0.5,
      sizeAttenuation: true, depthWrite: false
    });
    var points = new THREE.Points(geo, mat);
    points.rotation.x = -0.9;
    points.position.y = -4.5;
    scene.add(points);

    // Static wireframe shapes — fixed positions and poses
    var pickupSpecs = [
      {geo: new THREE.IcosahedronGeometry(1.6, 0), x: 6.8, y: 2.0, z: -2,   rx: 0.5, ry: 0.7, op: 0.22},
      {geo: new THREE.BoxGeometry(1.4, 1.4, 1.4),  x: -7.5, y: 3.2, z: -3,  rx: 0.4, ry: 0.8, op: 0.2},
      {geo: new THREE.TorusGeometry(1.0, 0.32, 8, 18), x: 8.2, y: -2.4, z: -4, rx: 1.1, ry: 0.3, op: 0.18},
      {geo: new THREE.OctahedronGeometry(1.1, 0), x: -6.6, y: -1.6, z: -2.5, rx: 0.3, ry: 0.5, op: 0.2},
      {geo: new THREE.DodecahedronGeometry(1.0, 0), x: 2.6, y: 5.6, z: -5,  rx: 0.6, ry: 0.9, op: 0.16}
    ];
    pickupSpecs.forEach(function(s, n){
      var m = new THREE.LineSegments(
        new THREE.EdgesGeometry(s.geo),
        new THREE.LineBasicMaterial({color: n % 2 ? 0x0E8A5F : 0x2740D6, transparent: true, opacity: s.op})
      );
      m.position.set(s.x, s.y, s.z);
      m.rotation.set(s.rx, s.ry, 0);
      scene.add(m);
    });

    // Scroll state (smoothed for buttery motion)
    var scrollTarget = window.pageYOffset, scrollSmooth = scrollTarget;
    window.addEventListener('scroll', function(){
      scrollTarget = window.pageYOffset;
    }, {passive: true});

    var mouseX = 0, mouseY = 0;
    if (!reduced) {
      window.addEventListener('pointermove', function(e){
        mouseX = (e.clientX / window.innerWidth - 0.5);
        mouseY = (e.clientY / window.innerHeight - 0.5);
      }, {passive: true});
    }

    function resize(){
      var w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize);
    resize();

    var pos = geo.attributes.position;
    var t = 0;
    function frame(){
      requestAnimationFrame(frame);
      if (!reduced) {
        t += 0.012;
        // ease toward the real scroll position for buttery motion
        scrollSmooth += (scrollTarget - scrollSmooth) * 0.06;
        var s = scrollSmooth * 0.01;

        // ripple the dot lattice — scrolling "plays" the wave forward
        var phase = t + s * 1.4;
        var k = 0;
        for (var y2 = 0; y2 < ROWS; y2++) {
          for (var x2 = 0; x2 < COLS; x2++) {
            var idx = k * 3 + 2;
            pos.array[idx] = Math.sin(x2 * 0.35 + phase) * Math.cos(y2 * 0.3 + phase * 0.8) * 0.6;
            k++;
          }
        }
        pos.needsUpdate = true;

        camera.position.x += (mouseX * 1.4 - camera.position.x) * 0.04;
        camera.position.y += (-mouseY * 1.0 - camera.position.y) * 0.04;
        camera.lookAt(0, 0, 0);
      }
      renderer.render(scene, camera);
    }
    frame();
  }

  /* ---------- 3D tilt on bento cells ---------- */
  if (!reduced && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.tilt').forEach(function(el){
      el.addEventListener('pointermove', function(e){
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform =
          'perspective(700px) rotateY(' + (px * 7) + 'deg) rotateX(' + (-py * 7) + 'deg) translateY(-2px)';
      });
      el.addEventListener('pointerleave', function(){
        el.style.transform = '';
      });
    });
  }
  /* ---------- active nav link highlighting ---------- */
  var navLinks = document.querySelectorAll('nav ul a');
  var sections = [];
  navLinks.forEach(function(a){
    var sec = document.querySelector(a.getAttribute('href'));
    if (sec) sections.push({link: a, sec: sec});
  });
  if ('IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting) {
          navLinks.forEach(function(a){ a.classList.remove('active'); });
          var m = sections.find(function(s){ return s.sec === en.target; });
          if (m) m.link.classList.add('active');
        }
      });
    }, {rootMargin: '-40% 0px -55% 0px'});
    sections.forEach(function(s){ obs.observe(s.sec); });
  }

  /* ---------- extra-smooth eased anchor scrolling ---------- */
  function easeInOutCubic(t){ return t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2; }
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    a.addEventListener('click', function(e){
      var target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      if (reduced) { target.scrollIntoView(); return; }
      var startY = window.pageYOffset;
      var endY = target.getBoundingClientRect().top + startY - 92;
      var dist = endY - startY;
      var dur = Math.min(1100, Math.max(500, Math.abs(dist) * 0.45));
      var t0 = null;
      function step(ts){
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur);
        window.scrollTo(0, startY + dist * easeInOutCubic(p));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
      history.pushState(null, '', a.getAttribute('href'));
    });
  });

  /* ---------- reveal sections on scroll ---------- */
  var revealables = document.querySelectorAll('section, .contact-inner');
  revealables.forEach(function(el){ el.classList.add('reveal'); });
  if (!reduced && 'IntersectionObserver' in window) {
    var rObs = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting) { en.target.classList.add('in'); rObs.unobserve(en.target); }
      });
    }, {rootMargin: '0px 0px -12% 0px'});
    revealables.forEach(function(el){ rObs.observe(el); });
  } else {
    revealables.forEach(function(el){ el.classList.add('in'); });
  }

  /* ---------- contact form (backend-ready) ---------- */
  // To connect a backend later, set FORM_ENDPOINT to your API URL
  // (e.g. a Formspree endpoint, a serverless function, or your own server).
  // The form POSTs JSON: { name, email, message }
  var FORM_ENDPOINT = ''; // e.g. 'https://formspree.io/f/yourid' or '/api/contact'

  var form = document.getElementById('contact-form');
  var status = document.getElementById('form-status');
  if (form) {
    form.addEventListener('submit', function(e){
      e.preventDefault();
      status.className = 'form-status';
      var data = {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        message: form.message.value.trim()
      };
      if (!data.name || !data.email || !data.message) {
        status.textContent = 'Please fill in all fields.';
        status.classList.add('err');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        status.textContent = 'Please enter a valid email address.';
        status.classList.add('err');
        return;
      }
      if (!FORM_ENDPOINT) {
        status.textContent = 'Form is not connected to a backend yet.';
        status.classList.add('err');
        return;
      }
      var btn = form.querySelector('button');
      btn.disabled = true;
      status.textContent = 'Sending…';
      fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
        body: JSON.stringify(data)
      }).then(function(res){
        if (!res.ok) throw new Error('Request failed');
        status.textContent = 'Message sent — +100 XP. Thank you!';
        status.classList.add('ok');
        form.reset();
      }).catch(function(){
        status.textContent = 'Something went wrong. Please try again or use a link above.';
        status.classList.add('err');
      }).finally(function(){
        btn.disabled = false;
      });
    });
  }
})();
