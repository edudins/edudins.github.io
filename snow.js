// Falling snow that settles on the golden headings and at the bottom of the page,
// drifts in changing wind and is shaken loose by scrolling or shaking the phone.
(function () {
    if (!(window.SITE_SETTINGS || {}).snow) return; // switched off in settings.js

    var TEXT = 'h1, h2'; // the golden headings
    var NAVBAR = 40;     // flakes appear just under the navbar
    var COLUMN = 6;      // width of one slice of the snow on the floor, px
    var LETTER = 2;      // narrower slices on text, to follow the letter shapes
    var MAX_LOOSE = 60;  // most flakes thrown up by scrolling at once

    // Everything is drawn on one canvas, which stays smooth where hundreds of elements don't.
    var layer = document.createElement('canvas');
    layer.className = 'snow';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    var screen = layer.getContext('2d');

    // One soft white dot, drawn once and copied for every flake.
    var dot = document.createElement('canvas');
    dot.width = dot.height = 32;
    var pen = dot.getContext('2d');
    var glow = pen.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0.5, 'white');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    pen.fillStyle = glow;
    pen.fillRect(0, 0, 32, 32);

    // A surface is something snow can rest on, cut into narrow columns.
    // shape[i] is how far below y the column's top is (null = gap, snow falls through),
    // heights[i] is how much snow lies on it.
    var floor, ledges = [];
    var width, height, flakes = [], loose = [];
    var wind = 0, targetWind = 30, nextGust = 0, last = null, lastScroll = window.scrollY;
    var tilt = 0, lastPull = null, lastShake = 0; // from the phone's motion sensors

    function random(min, max) { return min + Math.random() * (max - min); }

    // x and y are page positions of the surface's top left corner.
    function makeSurface(x, y, step, shape, max) {
        return { x: x, y: y, step: step, shape: shape, max: max, heights: shape.map(function () { return 0; }) };
    }

    // The characters of a text node, grouped by the line they are on.
    function linesOf(node) {
        var range = document.createRange();
        var lines = {};
        for (var i = 0; i < node.length; i++) {
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            var box = range.getBoundingClientRect();
            if (!box.width || !node.data[i].trim()) continue;
            var key = Math.round(box.top);
            (lines[key] = lines[key] || []).push({ text: node.data[i], box: box });
        }
        return Object.values(lines);
    }

    // Draws a line of text out of sight and notes the highest painted pixel in each column.
    function traceLine(letters, style) {
        var first = letters[0].box;
        var lastBox = letters[letters.length - 1].box;
        var canvas = document.createElement('canvas');
        canvas.width = Math.ceil(lastBox.right - first.left) + 4;
        canvas.height = Math.ceil(first.height);
        var context = canvas.getContext('2d', { willReadFrequently: true });
        context.font = style.fontStyle + ' ' + style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
        var baseline = context.measureText('x').fontBoundingBoxAscent;
        letters.forEach(function (letter) {
            context.fillText(letter.text, letter.box.left - first.left, baseline);
        });

        var pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        var shape = [];
        for (var x = 0; x < canvas.width; x += LETTER) {
            var top = null;
            for (var y = 0; y < canvas.height && top === null; y++) {
                if (pixels[(y * canvas.width + x) * 4 + 3] > 100) top = y;
            }
            shape.push(top);
        }
        return makeSurface(first.left, first.top + window.scrollY, LETTER, shape, 5);
    }

    function findLedges() {
        ledges = [];
        document.querySelectorAll(TEXT).forEach(function (element) {
            var walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
                var style = getComputedStyle(walker.currentNode.parentElement);
                linesOf(walker.currentNode).forEach(function (letters) {
                    ledges.push(traceLine(letters, style));
                });
            }
        });
    }

    // Where a surface's top edge is on the screen right now.
    function screenY(surface) {
        return surface.y - window.scrollY;
    }

    function makeFlake(x, y) {
        var size = random(3, 9);
        return { size: size, alpha: random(0.5, 1), x: x, y: y, vx: 0, vy: 0, fall: 18 + size * 6, phase: random(0, 6.3) };
    }

    // The page's full height, where the snow at the bottom lies.
    function pageEnd() {
        return document.documentElement.scrollHeight;
    }

    // Fit the surfaces and the number of flakes to the window.
    function resize() {
        width = layer.clientWidth;
        height = layer.clientHeight;
        var sharpness = Math.min(window.devicePixelRatio || 1, 1.5);
        layer.width = width * sharpness;
        layer.height = height * sharpness;
        screen.setTransform(sharpness, 0, 0, sharpness, 0, 0);
        var flat = new Array(Math.ceil(width / COLUMN) + 2).fill(0);
        floor = makeSurface(0, pageEnd(), COLUMN, flat, Math.min(90, height * 0.12));
        findLedges();

        var wanted = Math.min(160, Math.round(width / 8));
        while (flakes.length < wanted) flakes.push(makeFlake(random(0, width), random(NAVBAR, height)));
        flakes.length = wanted;
    }

    // Adds snow to a column and, less, to its neighbours.
    function pileUp(surface, i, amount) {
        [0.25, 0.5, 0.25].forEach(function (part, offset) {
            var j = i + offset - 1;
            if (surface.shape[j] === null || surface.shape[j] === undefined) return;
            surface.heights[j] = Math.min(surface.max, surface.heights[j] + amount * part);
        });
    }

    // Lets a falling flake settle if it just reached the snow on a surface.
    function land(flake, previousY) {
        if (flake.vy <= 0) return false;
        return [floor].concat(ledges).some(function (surface) {
            var i = Math.round((flake.x + flake.size / 2 - surface.x) / surface.step);
            var shape = surface.shape[i];
            if (shape === null || shape === undefined || surface.heights[i] >= surface.max) return false;

            var top = screenY(surface) + shape - surface.heights[i] - flake.size / 2;
            var crossed = flake.y >= top && (previousY <= top + 2 || surface === floor);
            if (crossed) pileUp(surface, i, flake.size * 0.6);
            return crossed;
        });
    }

    // Snow slides off steep slopes, but not across gaps or big steps in the surface.
    function settle(surface) {
        var h = surface.heights, shape = surface.shape;
        for (var i = 0; i < h.length - 1; i++) {
            if (shape[i] === null || shape[i + 1] === null || Math.abs(shape[i] - shape[i + 1]) > 3) continue;
            var difference = h[i] - h[i + 1];
            if (Math.abs(difference) > 2) {
                var slide = (difference - Math.sign(difference) * 2) / 2;
                h[i] -= slide;
                h[i + 1] += slide;
            }
        }
    }

    // Draws the snow on one surface: one blob for every unbroken run of snowy columns.
    function drawSurface(surface) {
        var y = screenY(surface);
        if (y < NAVBAR - 20 || y > height + 1) return;

        var top = [], bottom = [];
        for (var i = 0; i <= surface.heights.length; i++) {
            var h = surface.heights[i];
            if (h > 0.4) {
                var x = surface.x + i * surface.step;
                var base = y + surface.shape[i];
                top.push([x, base - h]);
                bottom.unshift([x, base + (surface === floor ? 0 : 1)]);
            } else if (top.length) {
                top.concat(bottom).forEach(function (point, k) {
                    screen[k ? 'lineTo' : 'moveTo'](point[0], point[1]);
                });
                screen.closePath();
                top = [];
                bottom = [];
            }
        }
    }

    // Bigger flakes fall faster and catch more wind; dt is seconds since the last frame.
    function move(flake, dt, time) {
        flake.vx += ((wind + tilt) * (flake.size / 7) - flake.vx) * dt * 1.5;
        flake.vy += (flake.fall - flake.vy) * dt * 2;
        flake.x += (flake.vx + Math.sin(time * 1.3 + flake.phase) * 12) * dt;
        flake.y += flake.vy * dt;
        if (flake.x < -10) flake.x += width + 20;
        if (flake.x > width + 10) flake.x -= width + 20;
    }

    // A flake that left the screen keeps falling unseen and joins the snow at the page's end.
    function fallOut(flake) {
        if (flake.y <= height) return false;
        if (screenY(floor) > height + 1) pileUp(floor, Math.round(flake.x / COLUMN), flake.size * 0.6);
        return true;
    }

    function drawFlake(flake) {
        screen.globalAlpha = flake.alpha;
        screen.drawImage(dot, flake.x, flake.y, flake.size, flake.size);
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
        screen.clearRect(0, 0, width, height);

        flakes.forEach(function (flake) {
            var previousY = flake.y;
            move(flake, dt, time);
            if (land(flake, previousY) || fallOut(flake)) {
                flake.x = random(0, width);
                flake.y = NAVBAR;
                flake.vy = 0;
            }
            drawFlake(flake);
        });

        // Flakes thrown up by scrolling disappear once they land.
        for (var i = loose.length - 1; i >= 0; i--) {
            var flake = loose[i];
            var previousY = flake.y;
            move(flake, dt, time);
            if (land(flake, previousY) || fallOut(flake)) {
                loose.splice(i, 1);
            } else {
                drawFlake(flake);
            }
        }

        var surfaces = [floor].concat(ledges);
        surfaces.forEach(settle);
        screen.globalAlpha = 0.92;
        screen.fillStyle = '#eef4fb';
        screen.beginPath();
        surfaces.forEach(drawSurface);
        screen.fill();
        requestAnimationFrame(frame);
    }

    function onScroll() {
        var delta = window.scrollY - lastScroll;
        lastScroll = window.scrollY;
        var strength = Math.min(Math.abs(delta), 80);
        if (!strength) return;
        floor.y = pageEnd();

        // Falling flakes shift with the page.
        var span = height - NAVBAR;
        flakes.forEach(function (flake) {
            flake.y = NAVBAR + (((flake.y - delta * 0.3 - NAVBAR) % span) + span) % span;
        });

        throwSnow(strength);
    }

    // Part of the snow on screen is thrown up and falls again; strength is up to 80.
    function throwSnow(strength) {
        var share = Math.min(0.35, strength / 200);
        [floor].concat(ledges).forEach(function (surface) {
            var y = screenY(surface);
            surface.heights.forEach(function (h, i) {
                if (h > 3 && y > NAVBAR && y <= height + 1 && loose.length < MAX_LOOSE && Math.random() < 0.1 * surface.step / 2) {
                    var flake = makeFlake(surface.x + i * surface.step, y + surface.shape[i] - h - 10);
                    flake.vy = -random(2, 6) * strength;
                    flake.vx = random(-40, 40);
                    loose.push(flake);
                }
                surface.heights[i] = h * (1 - share);
            });
        });
    }

    // Leaning the phone left or right blows the snow that way.
    function onTilt(event) {
        tilt = Math.max(-45, Math.min(45, event.gamma || 0)) * 4;
    }

    // A shake is a sudden change in the pull on the phone.
    function onShake(event) {
        var pull = event.accelerationIncludingGravity;
        if (!pull || pull.x === null) return;
        if (lastPull) {
            var jolt = Math.abs(pull.x - lastPull.x) + Math.abs(pull.y - lastPull.y) + Math.abs(pull.z - lastPull.z);
            if (jolt > 12 && event.timeStamp - lastShake > 250) {
                lastShake = event.timeStamp;
                floor.y = pageEnd();
                throwSnow(Math.min(80, jolt * 3));
            }
        }
        lastPull = { x: pull.x, y: pull.y, z: pull.z };
    }

    function listenToPhone() {
        window.addEventListener('deviceorientation', onTilt);
        window.addEventListener('devicemotion', onShake);
    }

    // iPhones only share their sensors after the visitor taps and agrees; others just do.
    function askForSensors(event) {
        if (event.target.closest('a, summary')) return; // don't interrupt links and menus
        document.removeEventListener('click', askForSensors);
        DeviceMotionEvent.requestPermission().then(function (answer) {
            if (answer === 'granted') listenToPhone();
        });
    }

    if (window.DeviceMotionEvent && DeviceMotionEvent.requestPermission) {
        document.addEventListener('click', askForSensors);
    } else {
        listenToPhone();
    }

    resize();
    document.fonts.ready.then(findLedges); // text moves a little once the web font arrives
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true });
    requestAnimationFrame(frame);
})();
