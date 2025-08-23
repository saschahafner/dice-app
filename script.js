document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const numDiceInput = document.getElementById('num-dice');
    const diceSidesContainer = document.getElementById('dice-sides-container');
    const rollButton = document.getElementById('roll-button');
    const resultsDiv = document.getElementById('results');
    const sceneContainer = document.getElementById('scene-container');

    // Three.js variables
    let scene, camera, renderer;
    const diceMeshes = [];

    // Initialize Three.js scene
    function initThree() {
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0xffffff);

        // Camera
        camera = new THREE.PerspectiveCamera(75, sceneContainer.clientWidth / sceneContainer.clientHeight, 0.1, 1000);
        camera.position.z = 5;

        // Renderer
        renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(sceneContainer.clientWidth, sceneContainer.clientHeight);
        sceneContainer.appendChild(renderer.domElement);

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
        directionalLight.position.set(10, 20, 0);
        scene.add(directionalLight);

        // Handle window resize
        window.addEventListener('resize', onWindowResize, false);

        animate();
    }

    // Animation loop
    function animate() {
        requestAnimationFrame(animate);
        diceMeshes.forEach(die => {
            if (die.isRolling) {
                die.rotation.x += 0.1;
                die.rotation.y += 0.1;
            }
        });
        renderer.render(scene, camera);
    }

    function onWindowResize() {
        camera.aspect = sceneContainer.clientWidth / sceneContainer.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(sceneContainer.clientWidth, sceneContainer.clientHeight);
    }

    // Create a texture for a die face
    function createFaceTexture(number, style, sides) {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 64;
        canvas.height = 64;
        context.fillStyle = 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = 'black';

        if (style === 'dots' && number <= 6) {
            drawDots(context, number);
        } else {
            let fontSize = 40;
            if (sides >= 8) fontSize = 35;
            if (sides >= 12) fontSize = 30;
            if (sides >= 20) fontSize = 25;
            if (number >= 10) fontSize *= 0.8;

            context.font = `bold ${Math.floor(fontSize)}px Arial`;
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillText(number, 32, 32);
        }
        return new THREE.CanvasTexture(canvas);
    }

    function drawDots(ctx, num) {
        const dotRadius = 6;
        const positions = {
            1: [[32, 32]],
            2: [[20, 20], [44, 44]],
            3: [[20, 20], [32, 32], [44, 44]],
            4: [[20, 20], [20, 44], [44, 20], [44, 44]],
            5: [[20, 20], [20, 44], [44, 20], [44, 44], [32, 32]],
            6: [[20, 20], [20, 32], [20, 44], [44, 20], [44, 32], [44, 44]]
        };

        if (positions[num]) {
            positions[num].forEach(([x, y]) => {
                ctx.beginPath();
                ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
                ctx.fill();
            });
        }
    }

    // Create a 3D die
    function createDie(sides, roll, faceStyle) {
        let geometry;
        switch (sides) {
            case 4:
                geometry = new THREE.TetrahedronGeometry(0.8);
                break;
            case 8:
                geometry = new THREE.OctahedronGeometry(0.8);
                break;
            case 12:
                geometry = new THREE.DodecahedronGeometry(0.8);
                break;
            case 20:
                geometry = new THREE.IcosahedronGeometry(0.8);
                break;
            case 6:
            default:
                geometry = new THREE.BoxGeometry(1, 1, 1);
                break;
        }

        let materials;
        if (sides === 6) {
            materials = [];
            for (let i = 1; i <= 6; i++) {
                materials.push(new THREE.MeshStandardMaterial({ map: createFaceTexture(i, faceStyle, sides) }));
            }
        } else {
            // For non-6-sided dice, show the rolled number on all faces
            const material = new THREE.MeshStandardMaterial({ map: createFaceTexture(roll, 'numbers', sides) });
            materials = material;
        }

        const die = new THREE.Mesh(geometry, materials);
        die.isRolling = false;
        return die;
    }

    // UI Logic
    function updateDiceSidesInputs() {
        const numDice = parseInt(numDiceInput.value);
        diceSidesContainer.innerHTML = '';
        for (let i = 1; i <= numDice; i++) {
            const label = document.createElement('label');
            label.textContent = `Die ${i} Sides:`;
            const input = document.createElement('input');
            input.type = 'number';
            input.className = 'dice-sides-input';
            input.value = '6';
            input.min = '2';
            const container = document.createElement('div');
            container.appendChild(label);
            container.appendChild(input);
            diceSidesContainer.appendChild(container);
        }
    }

    function getRotationForRoll(roll) {
        const halfPi = Math.PI / 2;
        // Face order: 1:+X, 2:-X, 3:+Y, 4:-Y, 5:+Z, 6:-Z
        const rotations = {
            1: { x: 0, y: 0, z: halfPi },    // +X to +Y
            2: { x: 0, y: 0, z: -halfPi },   // -X to +Y
            3: { x: 0, y: 0, z: 0 },         // +Y to +Y
            4: { x: Math.PI, y: 0, z: 0 },   // -Y to +Y
            5: { x: -halfPi, y: 0, z: 0 },   // +Z to +Y
            6: { x: halfPi, y: 0, z: 0 }     // -Z to +Y
        };
        return rotations[roll] || { x: 0, y: 0, z: 0 };
    }

    function rollDice() {
        // Clear previous dice
        diceMeshes.forEach(d => scene.remove(d));
        diceMeshes.length = 0;

        const sidesInputs = document.querySelectorAll('.dice-sides-input');
        const faceStyle = document.querySelector('input[name="face-style"]:checked').value;
        let total = 0;
        let resultsText = [];

        sidesInputs.forEach((input, index) => {
            const sides = parseInt(input.value);
            const roll = Math.floor(Math.random() * sides) + 1;
            total += roll;
            resultsText.push(roll);

            const die = createDie(sides, roll, faceStyle);
            // Position dice in the scene
            die.position.x = (index - (sidesInputs.length - 1) / 2) * 2;
            die.isRolling = true;
            scene.add(die);
            diceMeshes.push(die);

            // Stop rolling after a delay and set final orientation
            setTimeout(() => {
                die.isRolling = false;
                if (sides === 6) {
                    const targetRotation = getRotationForRoll(roll);
                    die.rotation.set(targetRotation.x, targetRotation.y, targetRotation.z);
                } else {
                    // A proper implementation would map the roll value to a specific rotation.
                    // For now, we just stop it at a random rotation for non-6-sided dice.
                    die.rotation.set(Math.random() * Math.PI * 2, Math.random() * Math.PI * 2, Math.random() * Math.PI * 2);
                }
            }, 1000 + Math.random() * 500);
        });

        resultsDiv.textContent = `Total: ${total} (Rolls: ${resultsText.join(', ')})`;
    }

    // Event Listeners
    numDiceInput.addEventListener('input', updateDiceSidesInputs);
    rollButton.addEventListener('click', rollDice);

    // Initial setup
    initThree();
    updateDiceSidesInputs();
    rollDice(); // Perform an initial roll
});
