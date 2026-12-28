// Falling snow that piles up, drifts in changing wind and is shaken loose by scrolling.
(function () {
    if (!(window.SITE_SETTINGS || {}).snow) return; // switched off in settings.js

    var NAVBAR = 40;      // flakes appear just under the navbar
    var COLUMN = 8;       // width of one slice of the pile, px
    var MAX_LOOSE = 160;  // most flakes thrown up by scrolling at once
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

    // The pile is a list of heights, one for each narrow column of the screen.
    var width, height, maxPile, pile = [], flakes = [], loose = [];
    var wind = 0, targetWind = 30, nextGust = 0, last = null, lastScroll = window.scrollY;

    function random(min, max) { return min + Math.random() * (max - min); }

    function makeFlake(x, y) {
        var el = document.createElement('div');
        var size = random(3, 9);
        el.className = 'snow-flake';
        el.style.width = el.style.height = size + 'px';
        el.style.opacity = random(0.5, 1);
        layer.appendChild(el);
        return { el: el, size: size, x: x, y: y, vx: 0, vy: 0, fall: 18 + size * 6, phase: random(0, 6.3) };
    }

    // Fit the pile and the number of flakes to the window.
    function resize() {
        width = layer.clientWidth;
        height = layer.clientHeight;
        maxPile = Math.min(90, height * 0.12);
        svg.setAttribute('height', maxPile + 10);
        var columns = Math.ceil(width / COLUMN) + 1;
        while (pile.length < columns) pile.push(0);
        pile.length = columns;

        var wanted = Math.min(160, Math.round(width / 9));
        while (flakes.length < wanted) flakes.push(makeFlake(random(0, width), random(NAVBAR, height)));
        while (flakes.length > wanted) flakes.pop().el.remove();
    }

    function columnAt(x) {
        return Math.max(0, Math.min(pile.length - 1, Math.round(x / COLUMN)));
    }

    // A landed flake raises its column and both neighbours.
    function land(flake) {
        var i = columnAt(flake.x);
        [[-1, 0.25], [0, 0.5], [1, 0.25]].forEach(function (spread) {
            var j = i + spread[0];
            if (j >= 0 && j < pile.length) pile[j] = Math.min(maxPile, pile[j] + flake.size * spread[1]);
        });
    }

    // Snow slides off steep slopes, and strong wind pushes it sideways.
    function settle(dt) {
        var i, move;
        for (i = 0; i < pile.length - 1; i++) {
            var difference = pile[i] - pile[i + 1];
            if (Math.abs(difference) > 3) {
                move = (difference - Math.sign(difference) * 3) / 2;
                pile[i] -= move;
                pile[i + 1] += move;
            }
        }
        if (Math.abs(wind) < 35) return;
        var direction = Math.sign(wind);
        var start = direction > 0 ? pile.length - 2 : 1;
        for (i = start; i >= 0 && i < pile.length; i -= direction) {
            move = Math.min(pile[i] * dt * 0.08, maxPile - pile[i + direction]);
            pile[i] -= move;
            pile[i + direction] += move;
        }
    }

    function drawPile() {
        var base = maxPile + 10;
        var d = 'M0 ' + base;
        for (var i = 0; i < pile.length; i++) d += ' L' + i * COLUMN + ' ' + (base - pile[i]).toFixed(1);
        path.setAttribute('d', d + ' L' + (pile.length - 1) * COLUMN + ' ' + base + ' Z');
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

    function landed(flake) {
        return flake.vy > 0 && flake.y >= height - pile[columnAt(flake.x)] - flake.size;
    }

    function show(flake) {
        flake.el.style.transform = 'translate3d(' + flake.x + 'px,' + flake.y + 'px,0)';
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
            move(flake, dt, time);
            if (landed(flake) || flake.y > height) {
                land(flake);
                flake.x = random(0, width);
                flake.y = NAVBAR;
                flake.vy = 0;
            }
            show(flake);
        });

        for (var i = loose.length - 1; i >= 0; i--) {
            var flake = loose[i];
            move(flake, dt, time);
            if (landed(flake) || flake.y > height) {
                land(flake);
                flake.el.remove();
                loose.splice(i, 1);
            } else {
                show(flake);
            }
        }

        settle(dt);
        drawPile();
        requestAnimationFrame(frame);
    }

    function onScroll() {
        var delta = window.scrollY - lastScroll;
        lastScroll = window.scrollY;
        var strength = Math.min(Math.abs(delta), 80);
        if (!strength) return;

        // Falling flakes shift with the page.
        flakes.forEach(function (flake) {
            flake.y -= delta * 0.3;
            var span = height - NAVBAR;
            flake.y = NAVBAR + (((flake.y - NAVBAR) % span) + span) % span;
        });

        // Part of the pile is thrown up and falls again.
        var share = Math.min(0.35, strength / 200);
        for (var i = 0; i < pile.length; i++) {
            if (pile[i] > 4 && loose.length < MAX_LOOSE && Math.random() < 0.3) {
                var flake = makeFlake(i * COLUMN, height - pile[i] - 10);
                flake.vy = -random(2, 6) * strength;
                flake.vx = random(-40, 40);
                loose.push(flake);
            }
            pile[i] *= 1 - share;
        }
    }

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true });
    requestAnimationFrame(frame);
})();
