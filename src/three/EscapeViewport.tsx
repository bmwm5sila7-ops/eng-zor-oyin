import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildRoom, InteractableTarget, RoomBuildResult } from './roomBuilders';
import { CameraPreset, RoomId, RoomPuzzleState } from '../types/game';

interface EscapeViewportProps {
  roomId: RoomId;
  puzzleState: RoomPuzzleState;
  isMenuMode: boolean;
  cameraPresetTrigger: { preset: CameraPreset; seq: number } | null;
  mobileMoveVec: { x: number; y: number };
  onInteract: (interactId: string) => void;
  onHoverChange: (label: string | null) => void;
}

// Pre-allocated math helpers outside render loop (Zero GC)
const _pointer = new THREE.Vector2();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDelta = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const EscapeViewport: React.FC<EscapeViewportProps> = ({
  roomId,
  puzzleState,
  isMenuMode,
  cameraPresetTrigger,
  mobileMoveVec,
  onInteract,
  onHoverChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced with latest props without remounting WebGL
  const roomIdRef = useRef<RoomId>(roomId);
  const puzzleStateRef = useRef<RoomPuzzleState>(puzzleState);
  const isMenuModeRef = useRef<boolean>(isMenuMode);
  const mobileMoveRef = useRef<{ x: number; y: number }>(mobileMoveVec);
  const onInteractRef = useRef(onInteract);
  const onHoverRef = useRef(onHoverChange);

  const transitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(0.2, 1.85, 2.55),
    target: new THREE.Vector3(0, 1.25, -1.2),
  });

  const switchRoomFnRef = useRef<((id: RoomId) => void) | null>(null);

  useEffect(() => {
    puzzleStateRef.current = puzzleState;
  }, [puzzleState]);

  useEffect(() => {
    isMenuModeRef.current = isMenuMode;
  }, [isMenuMode]);

  useEffect(() => {
    mobileMoveRef.current = mobileMoveVec;
  }, [mobileMoveVec]);

  useEffect(() => {
    onInteractRef.current = onInteract;
  }, [onInteract]);

  useEffect(() => {
    onHoverRef.current = onHoverChange;
  }, [onHoverChange]);

  useEffect(() => {
    if (cameraPresetTrigger) {
      transitionRef.current.pos.set(...cameraPresetTrigger.preset.position);
      transitionRef.current.target.set(...cameraPresetTrigger.preset.target);
      transitionRef.current.active = true;
    }
  }, [cameraPresetTrigger]);

  useEffect(() => {
    if (roomIdRef.current !== roomId) {
      roomIdRef.current = roomId;
      switchRoomFnRef.current?.(roomId);
    }
  }, [roomId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0c10);
    scene.fog = new THREE.FogExp2(0x0b0c10, 0.045);

    // Studio Reflection Environment (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      56,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      45
    );
    camera.position.set(0.2, 1.85, 2.55);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 1.25, -1.2);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 0.65;
    controls.maxDistance = 3.5;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.8;
    controls.update();

    controls.addEventListener('start', () => {
      transitionRef.current.active = false;
    });

    // Warm/Cool Balanced 3-Point Room Lighting
    const hemiLight = new THREE.HemisphereLight(0x9ec5e8, 0x3b2a1c, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffdfb0, 1.6);
    keyLight.position.set(2.5, 3.6, 2.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    const d = 5.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const chandelierFill = new THREE.PointLight(0xffc97d, 1.5, 11, 1.4);
    chandelierFill.position.set(0, 2.95, 0);
    scene.add(chandelierFill);

    const rimLight = new THREE.PointLight(0x7aa7d6, 0.85, 10, 1.5);
    rimLight.position.set(3.8, 2.1, 1.5);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let currentRoom: RoomBuildResult | null = null;
    let interactableMap = new Map<string, InteractableTarget>();

    const disposeCurrentRoom = () => {
      if (!currentRoom) return;
      scene.remove(currentRoom.group);
      currentRoom.disposables.forEach((item) => {
        try {
          item.dispose();
        } catch {
          // ignore
        }
      });
      currentRoom = null;
      interactableMap.clear();
    };

    const loadRoom = (id: RoomId) => {
      disposeCurrentRoom();
      const built = buildRoom(id, maxAniso, isSoftwareGl);
      currentRoom = built;
      scene.add(built.group);
      built.interactables.forEach((t) => interactableMap.set(t.id, t));

      // Reset camera overview on room switch
      transitionRef.current.pos.set(0.2, 1.85, 2.55);
      transitionRef.current.target.set(0, 1.25, -1.2);
      transitionRef.current.active = true;

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
    };

    switchRoomFnRef.current = loadRoom;
    loadRoom(roomIdRef.current);

    // Keyboard state (WASD + Arrows)
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keys[e.code] = true;
      if (e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' || e.code.startsWith('Arrow')) {
        transitionRef.current.active = false;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Raycasting for hover & click/tap
    const raycaster = new THREE.Raycaster();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverCheck = 0;
    let currentHoverId: string | null = null;

    const updatePointerCoords = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const findHitInteractable = (): InteractableTarget | null => {
      if (!currentRoom) return null;
      raycaster.setFromCamera(_pointer, camera);
      const targets = currentRoom.interactables.map((i) => i.object);
      const hits = raycaster.intersectObjects(targets, true);
      for (const hit of hits) {
        if (!hit.object.visible) continue;
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (obj.userData && obj.userData.interactId) {
            // Check visibility up hierarchy
            let visible = true;
            let vCheck: THREE.Object3D | null = hit.object;
            while (vCheck) {
              if (!vCheck.visible) {
                visible = false;
                break;
              }
              vCheck = vCheck.parent;
            }
            if (visible) {
              return interactableMap.get(obj.userData.interactId) || null;
            }
          }
          obj = obj.parent;
        }
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isMenuModeRef.current) return;
      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;

      updatePointerCoords(e.clientX, e.clientY);
      const hit = findHitInteractable();
      const nextId = hit ? hit.id : null;
      if (nextId !== currentHoverId) {
        currentHoverId = nextId;
        canvas.style.cursor = hit ? 'pointer' : 'grab';
        onHoverRef.current(hit ? hit.label : null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isMenuModeRef.current) return;
      const dx = e.clientX - pointerDownX;
      const dy = e.clientY - pointerDownY;
      if (Math.hypot(dx, dy) > 10) return; // Was a camera drag, not a click/tap

      updatePointerCoords(e.clientX, e.clientY);
      const hit = findHitInteractable();
      if (hit) {
        if (hit.focusPosition && hit.focusTarget) {
          transitionRef.current.pos.set(...hit.focusPosition);
          transitionRef.current.target.set(...hit.focusTarget);
          transitionRef.current.active = true;
        }
        onInteractRef.current(hit.id);
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation & Paced Loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (isMenuModeRef.current) {
        // Gentle atmospheric showcase orbit on Main Menu
        const angle = elapsed * 0.18;
        _desiredPos.set(Math.sin(angle) * 2.4, 1.85, Math.cos(angle) * 2.4);
        _desiredTarget.set(0, 1.25, -0.8);
        camera.position.lerp(_desiredPos, 1 - Math.exp(-3 * dt));
        controls.target.lerp(_desiredTarget, 1 - Math.exp(-3 * dt));
      } else {
        // Scripted smooth camera preset/focus glide
        if (transitionRef.current.active) {
          const dampK = 5.5;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, transitionRef.current.pos.x, dampK, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, transitionRef.current.pos.y, dampK, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, transitionRef.current.pos.z, dampK, dt);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, transitionRef.current.target.x, dampK, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, transitionRef.current.target.y, dampK, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, transitionRef.current.target.z, dampK, dt);

          if (
            camera.position.distanceTo(transitionRef.current.pos) < 0.03 &&
            controls.target.distanceTo(transitionRef.current.target) < 0.03
          ) {
            transitionRef.current.active = false;
          }
        }

        // WASD / Arrow / Mobile D-Pad Walk Movement inside room bounds
        const forwardInput =
          (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) -
          (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) +
          mobileMoveRef.current.y;
        const strafeInput =
          (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) -
          (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) +
          mobileMoveRef.current.x;

        if (Math.abs(forwardInput) > 0.01 || Math.abs(strafeInput) > 0.01) {
          camera.getWorldDirection(_forward);
          _forward.y = 0;
          _forward.normalize();
          _right.crossVectors(_forward, camera.up).normalize();

          const speed = 2.6 * dt;
          _moveDelta.set(0, 0, 0);
          _moveDelta.addScaledVector(_forward, forwardInput * speed);
          _moveDelta.addScaledVector(_right, strafeInput * speed);

          const nextTargetX = THREE.MathUtils.clamp(controls.target.x + _moveDelta.x, -2.9, 2.9);
          const nextTargetZ = THREE.MathUtils.clamp(controls.target.z + _moveDelta.z, -2.9, 2.9);
          const actualDx = nextTargetX - controls.target.x;
          const actualDz = nextTargetZ - controls.target.z;

          controls.target.x = nextTargetX;
          controls.target.z = nextTargetZ;
          camera.position.x = THREE.MathUtils.clamp(camera.position.x + actualDx, -3.5, 3.5);
          camera.position.z = THREE.MathUtils.clamp(camera.position.z + actualDz, -3.5, 3.5);
        }
      }

      // Clamp camera height inside ceiling & above floor
      camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.75, 3.35);
      controls.update();

      if (currentRoom) {
        currentRoom.update(dt, elapsed, puzzleStateRef.current);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      disposeCurrentRoom();
      envRT.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  if (contextLost) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#0b0c10] text-[#f3efe6] p-6 text-center">
        <p className="font-display text-xl mb-2">3D Grafika Tiklanmoqda</p>
        <p className="text-sm text-[#a8a29e]">WebGL konteksti vaqtincha to'xtadi. Sahifani yangilang.</p>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full relative" />;
};
