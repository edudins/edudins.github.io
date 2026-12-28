// Falling snow that settles on text and the bottom of the screen,
// drifts in changing wind and is shaken loose by scrolling.
(function () {
    if (!(window.SITE_SETTINGS || {}).snow) return; // switched off in settings.js

    var TEXT = 'h1, h2, #welcome-subtitle, .contact-contact, #contact-footnote';
    var NAVBAR = 40;     // flakes appear just under the navbar
    var COLUMN = 6;      // width of one slice of a snow surface, px
    var MAX_LOOSE = 160; // most flakes thrown up by scrolling at once
    var SVG = 'http://www.w3.org/2000/svg';

    var layer = document.createElement('div');
    layer.className = 'snow';
    layer.setAttribute('aria-hidden', 'true');
    var svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'snow-pile');
    var path = document.createElementNS(SVG, 'path');
    svg.appendChild(path);
    layer.appendChild(svg);
    document.body.appendChild(layer);

    // A surface is something snow can rest on: a list of snow heights, one per column.
    var floor, ledges = [];
    var width, height, flakes = [], loose = [];
    var wind = 0, targetWind = 30, nextGust = 0, last = null, lastScroll = window.scrollY;

    function random(min, max) { return min + Math.random() * (max - min); }

    // x and y are page positions of the surface's left end and top edge.
    function makeSurface(x, y, length, max) {
        var heights = [];
        for (var i = 0; i <= length / COLUMN; i++) heights.push(0);
        return { x: x, y: y, max: max, heights: heights };
    }

    // One ledge for every line of text, just above the letters.
    function findLedges() {
        var range = document.createRange();
        ledges = [];
        document.querySelectorAll(TEXT).forEach(function (element) {
            var walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
                if (!walker.currentNode.textContent.trim()) continue;
                range.selectNodeContents(walker.currentNode);
                Array.from(range.getClientRects()).forEach(function (line) {
                    var letterTop = line.top + line.height * 0.2;
                    ledges.push(makeSurface(line.left, letterTop + window.scrollY, line.width, 7));
                });
            }
        });
    }

    // Where a surface's top edge is on the screen right now (the floor never moves).
    function screenY(surface) {
        return surface === floor ? height : surface.y - window.scrollY;
    }

    function makeFlake(x, y) {
        var element = document.createElement('div');
        var size = random(3, 9);
        element.className = 'snow-flake';
        element.style.width = element.style.height = size + 'px';
        element.style.opacity = random(0.5, 1);
        layer.appendChild(element);
        return { element: element, size: size, x: x, y: y, vx: 0, vy: 0, fall: 18 + size * 6, phase: random(0, 6.3) };
    }

    // Fit the surfaces and the number of flakes to the window.
    function resize() {
        width = layer.clientWidth;
        height = layer.clientHeight;
        floor = makeSurface(0, height, width + COLUMN, Math.min(90, height * 0.12));
        findLedges();

        var wanted = Math.min(220, Math.round(width / 6));
        while (flakes.length < wanted) flakes.push(makeFlake(random(0, width), random(NAVBAR, height)));
        while (flakes.length > wanted) flakes.pop().element.remove();
    }

    // Lets a falling flake settle if it just crossed the snow on a surface.
    function land(flake, previousY) {
        if (flake.vy <= 0) return false;
        return [floor].concat(ledges).some(function (surface) {
            var i = Math.round((flake.x - surface.x) / COLUMN);
            var h = surface.heights;
            if (i < 0 || i >= h.length || h[i] >= surface.max) return false;

            var top = screenY(surface) - h[i] - flake.size;
            var crossed = flake.y >= top && (previousY <= top + 2 || surface === floor);
            if (!crossed) return false;

            h[i] = Math.min(surface.max, h[i] + flake.size * 0.5);
            if (i > 0) h[i - 1] = Math.min(surface.max, h[i - 1] + flake.size * 0.25);
            if (i < h.length - 1) h[i + 1] = Math.min(surface.max, h[i + 1] + flake.size * 0.25);
            return true;
        });
    }

    // Snow slides off steep slopes, so piles stay rounded.
    function settle(surface) {
        var h = surface.heights;
        for (var i = 0; i < h.length - 1; i++) {
            var difference = h[i] - h[i + 1];
            if (Math.abs(difference) > 3) {
                var slide = (difference - Math.sign(difference) * 3) / 2;
                h[i] -= slide;
                h[i + 1] += slide;
            }
        }
    }

    // Path outline of the snow on one surface; empty if there is none to see.
    function outline(surface) {
        var y = screenY(surface);
        if (y < NAVBAR || y > height) return '';
        if (!surface.heights.some(function (h) { return h > 0.5; })) return '';

        var d = 'M' + surface.x + ' ' + y;
        var last = surface.heights.length - 1;
        surface.heights.forEach(function (h, i) {
            var taper = surface === floor ? 1 : Math.min(1, i / 4, (last - i) / 4); // rounded ends
            d += ' L' + (surface.x + i * COLUMN) + ' ' + (y - h * taper).toFixed(1);
        });
        return d + ' L' + (surface.x + (surface.heights.length - 1) * COLUMN) + ' ' + y + ' Z ';
    }

    // Bigger flakes fall faster and catch more wind; dt is seconds since the last frame.
    function move(flake, dt, time) {
        flake.vx += (wind * (flake.size / 7) - flake.vx) * dt * 1.5;
        flake.vy += (flake.fall - flake.vy) * dt * 2;
        flake.x += (flake.vx + Math.sin(time * 1.3 + flake.phase) * 12) * dt;
        flake.y += flake.vy * dt;
        if (flake.x < -10) flake.x += width + 20;
        if (flake.x > width + 10) flake.x -= width + 20;
    }

    function show(flake) {
        flake.element.style.transform = 'translate3d(' + flake.x + 'px,' + flake.y + 'px,0)';
    }

    function frame(now) {
        var time = now / 1000;
        var dt = last === null ? 0 : Math.min(0.05, time - last);
        last = time;

        if (time > nextGust) {
            // Mostly swap direction, sometimes just change strength.
            var direction = Math.random() < 0.7 ? -Math.sign(targetWind) : Math.sign(targetWind);
            targetWind = direction * random(10, 90);
            nextGust = time + random(3, 8);
        }
        wind += (targetWind - wind) * dt * 0.6;

        flakes.forEach(function (flake) {
            var previousY = flake.y;
            move(flake, dt, time);
            if (land(flake, previousY) || flake.y > height) {
                flake.x = random(0, width);
                flake.y = NAVBAR;
                flake.vy = 0;
            }
            show(flake);
        });

        // Flakes thrown up by scrolling disappear once they land.
        for (var i = loose.length - 1; i >= 0; i--) {
            var flake = loose[i];
            var previousY = flake.y;
            move(flake, dt, time);
            if (land(flake, previousY) || flake.y > height) {
                flake.element.remove();
                loose.splice(i, 1);
            } else {
                show(flake);
            }
        }

        var surfaces = [floor].concat(ledges);
        surfaces.forEach(settle);
        path.setAttribute('d', surfaces.map(outline).join(''));
        requestAnimationFrame(frame);
    }

    function onScroll() {
        var delta = window.scrollY - lastScroll;
        lastScroll = window.scrollY;
        var strength = Math.min(Math.abs(delta), 80);
        if (!strength) return;

        // Falling flakes shift with the page.
        var span = height - NAVBAR;
        flakes.forEach(function (flake) {
            flake.y = NAVBAR + (((flake.y - delta * 0.3 - NAVBAR) % span) + span) % span;
        });

        // Part of the snow on screen is thrown up and falls again.
        var share = Math.min(0.35, strength / 200);
        [floor].concat(ledges).forEach(function (surface) {
            var y = screenY(surface);
            surface.heights.forEach(function (h, i) {
                if (h > 3 && y > NAVBAR && y <= height && loose.length < MAX_LOOSE && Math.random() < 0.3) {
                    var flake = makeFlake(surface.x + i * COLUMN, y - h - 10);
                    flake.vy = -random(2, 6) * strength;
                    flake.vx = random(-40, 40);
                    loose.push(flake);
                }
                surface.heights[i] = h * (1 - share);
            });
        });
    }

    resize();
    document.fonts.ready.then(findLedges); // text moves a little once the web font arrives
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true });
    requestAnimationFrame(frame);
})();
