// Card pictures and the portrait load like pictures on an old computer: a scan line runs down each one several
// times, every pass in smaller pixels, with a progress readout in the corner.
// A canvas covers the image while this happens and is then removed, so the image itself is
// never touched: without this script, or if anything fails, it simply shows.
(function () {
    if (!window.IntersectionObserver) return;

    var PASSES = [32, 16, 8, 4, 2]; // pixel block size of each pass, in screen (CSS) pixels
    var PASS_TIME = 380;            // ms one pass takes to run down the picture
    var STAGGER = 180;              // ms between pictures that come into view together
    var BAR = 12;                   // characters in the progress bar

    var loaders = new Map(); // host (the card, or the portrait's section) -> its loader, until done

    // Lays the canvas exactly over the image (inside its border), wherever the layout has put it.
    function place(loader) {
        var host = loader.host;
        var image = loader.image;
        var box = image.getBoundingClientRect();
        var frame = host.getBoundingClientRect();
        var style = loader.layer.style;
        style.left = box.left - frame.left - host.clientLeft + image.clientLeft + 'px';
        style.top = box.top - frame.top - host.clientTop + image.clientTop + 'px';
        style.width = box.width - 2 * image.clientLeft + 'px';
        style.height = box.height - 2 * image.clientTop + 'px';
    }

    // Shows the real image again.
    function finish(loader) {
        loader.layer.remove();
        loaders.delete(loader.host);
    }

    // The whole image in blocks of the given size: shrunk, then enlarged without smoothing.
    function pixelate(loader, block, width, height) {
        var small = loader.small;
        small.width = Math.max(1, Math.round(width / block));
        small.height = Math.max(1, Math.round(height / block));
        small.getContext('2d').drawImage(loader.image, 0, 0, small.width, small.height);
    }

    // "> [#####.......] 042%" in the bottom left corner.
    function readout(screen, done, height) {
        var filled = Math.floor(done * BAR);
        var percent = ('00' + Math.floor(done * 100)).slice(-3);
        var text = '> [' + '#'.repeat(filled) + '.'.repeat(BAR - filled) + '] ' + percent + '%';
        screen.font = '10px "JetBrains Mono", monospace';
        screen.textBaseline = 'middle';
        screen.fillStyle = colors.background;
        screen.fillRect(4, height - 20, screen.measureText(text).width + 8, 16);
        screen.fillStyle = colors.accent;
        screen.fillText(text, 8, height - 12);
    }

    // Draws the picture as it is "elapsed" ms after loading began.
    function draw(loader, elapsed) {
        var layer = loader.layer;
        var width = layer.clientWidth;
        var height = layer.clientHeight;
        var sharpness = window.devicePixelRatio || 1;
        var screen = loader.screen;

        // Resizing a canvas also clears it.
        layer.width = Math.round(width * sharpness);
        layer.height = Math.round(height * sharpness);
        screen.setTransform(sharpness, 0, 0, sharpness, 0, 0);
        screen.imageSmoothingEnabled = false;

        var pass = Math.floor(elapsed / PASS_TIME);
        var block = PASSES[pass];
        // The scan line moves in whole rows of blocks, so it ticks rather than glides.
        var line = Math.min(height, Math.floor((elapsed % PASS_TIME) / PASS_TIME * height / block + 1) * block);

        // Below the line: the previous pass, or the empty screen during the first one.
        if (pass > 0) {
            pixelate(loader, PASSES[pass - 1], width, height);
            screen.drawImage(loader.small, 0, 0, width, height);
        } else {
            screen.fillStyle = colors.background;
            screen.fillRect(0, 0, width, height);
        }

        // Above the line: this pass.
        pixelate(loader, block, width, height);
        var share = line / height;
        screen.drawImage(loader.small, 0, 0, loader.small.width, loader.small.height * share, 0, 0, width, line);

        // The line itself, with a faint trail.
        screen.fillStyle = colors.accent;
        screen.fillRect(0, line - 2, width, 2);
        screen.globalAlpha = 0.25;
        screen.fillRect(0, line - 10, width, 8);
        screen.globalAlpha = 1;

        readout(screen, elapsed / (PASSES.length * PASS_TIME), height);
    }

    // Runs one picture's animation from start to end.
    function run(loader, delay) {
        var start = null;

        function frame(now) {
            try {
                if (start === null) start = now + delay;
                var elapsed = now - start;
                if (elapsed >= PASSES.length * PASS_TIME) return finish(loader);
                if (elapsed >= 0) {
                    place(loader);
                    draw(loader, elapsed);
                }
                requestAnimationFrame(frame);
            } catch (error) {
                finish(loader);
                throw error;
            }
        }

        requestAnimationFrame(frame);
    }

    function prepare(image) {
        var host = image.closest('.card') || image.parentElement;
        var layer = document.createElement('canvas');
        var screen = layer.getContext('2d');
        if (!screen) return;
        layer.className = 'image-loader';
        layer.setAttribute('aria-hidden', 'true');

        var loader = { host: host, image: image, layer: layer, screen: screen, small: document.createElement('canvas') };
        host.appendChild(layer); // positioned absolutely, so the layout doesn't change
        place(loader);
        loaders.set(host, loader);
        observer.observe(host);
        if (resizes) {
            resizes.observe(host);
            resizes.observe(image);
        }
        image.addEventListener('error', function () { finish(loader); });
    }

    // Starts each picture once it is on screen and its image is ready.
    var observer = new IntersectionObserver(function (entries) {
        entries.filter(function (entry) { return entry.isIntersecting; }).forEach(function (entry, i) {
            var loader = loaders.get(entry.target);
            observer.unobserve(entry.target);
            if (!loader) return;
            loader.image.decode().then(
                function () { run(loader, i * STAGGER); },
                function () { finish(loader); }
            );
        });
    }, { threshold: 0.25 });

    // Covers that are still waiting follow their image when the layout changes.
    var resizes = window.ResizeObserver && new ResizeObserver(function (entries) {
        entries.forEach(function (entry) {
            var loader = loaders.get(entry.target.closest('.card, .contact'));
            if (loader) place(loader);
        });
    });

    // The canvas can't read CSS variables by itself.
    var tokens = getComputedStyle(document.documentElement);
    var colors = {
        accent: tokens.getPropertyValue('--color-accent').trim() || '#6ee7a8',
        background: tokens.getPropertyValue('--color-background').trim() || '#0a0e0c'
    };

    document.querySelectorAll('.card__image, .contact__portrait').forEach(prepare);
})();
