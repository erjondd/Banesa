"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Html,
  OrbitControls,
  Sky,
  Stars,
  useGLTF,
} from "@react-three/drei";
import { Group, Vector3 } from "three";
import type { ThreeElements } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { buildingConcept, getConceptHome } from "@/data/property";
import type { SelectedUnit } from "@/data/property";
import { getIllustrativeSun } from "@/data/solar";

export type { SelectedUnit } from "@/data/property";
export type TimeOfDay = "day" | "dusk" | "night";

type Vec3 = [number, number, number];

type BlockProps = ThreeElements["mesh"] & {
  position: Vec3;
  size: Vec3;
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
};

const FLOOR_COUNT = buildingConcept.floors;
const APARTMENT_COUNT = buildingConcept.apartmentsPerFloor;
const FLOOR_HEIGHT = 1.2;
const UNIT_WIDTH = 2.35;
const FRONT_Z = 2.6;
const CAMERA_FOV = 34;
const APARTMENT_VIEW_WIDTH = 8.8;
const PENTHOUSE_VIEW_WIDTH = 10.8;
const PENTHOUSE_SPACING = 5.3;
type SceneView = "building" | "approach" | "apartment" | "returning";

const APARTMENT_X = Array.from(
  { length: APARTMENT_COUNT },
  (_, index) => (index - (APARTMENT_COUNT - 1) / 2) * UNIT_WIDTH,
);
const PENTHOUSE_X = Array.from(
  { length: buildingConcept.rooftopApartments.length },
  (_, index) =>
    (index - (buildingConcept.rooftopApartments.length - 1) / 2) * PENTHOUSE_SPACING,
);

function getUnitPosition(unit: SelectedUnit) {
  return unit.kind === "penthouse"
    ? { x: PENTHOUSE_X[unit.apartment - 1], y: FLOOR_COUNT * FLOOR_HEIGHT + 0.24 }
    : { x: APARTMENT_X[unit.apartment - 1], y: (unit.floor - 1) * FLOOR_HEIGHT };
}

/* ------------------------------------------------------------------ */
/* Time-of-day look                                                    */
/* ------------------------------------------------------------------ */

type TimeConfig = {
  ambient: number;
  ambientColor: string;
  sun: number;
  sunColor: string;
  env: "city" | "sunset" | "night";
  bg: string;
  fog: string;
  grass: string;
  interiorBg: string;
  interiorLight: number;
};

const TIME_CONFIG: Record<TimeOfDay, TimeConfig> = {
  day: {
    ambient: 0.7,
    ambientColor: "#ffffff",
    sun: 1.9,
    sunColor: "#fff3e0",
    env: "city",
    bg: "#bcd4e0",
    fog: "#cfdde3",
    grass: "#6f8a5f",
    interiorBg: "#d9d5cb",
    interiorLight: 1,
  },
  dusk: {
    ambient: 0.45,
    ambientColor: "#ffd2b0",
    sun: 1.3,
    sunColor: "#ffb877",
    env: "sunset",
    bg: "#e4b48f",
    fog: "#d9a68a",
    grass: "#5d6b4c",
    interiorBg: "#3a2f33",
    interiorLight: 2.5,
  },
  night: {
    ambient: 0.18,
    ambientColor: "#8fa8ff",
    sun: 0.35,
    sunColor: "#8fa8ff",
    env: "night",
    bg: "#0a0f18",
    fog: "#0a0f18",
    grass: "#2a3426",
    interiorBg: "#10151c",
    interiorLight: 4,
  },
};

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

function Block({
  position,
  size,
  color,
  emissive,
  emissiveIntensity = 0,
  ...props
}: BlockProps) {
  return (
    <mesh position={position} castShadow receiveShadow {...props}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        roughness={0.78}
        emissive={emissive ?? "#000000"}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

function Cyl({
  position,
  args,
  color,
  emissive,
  emissiveIntensity = 0,
  rotation,
}: {
  position: Vec3;
  args: [number, number, number, number];
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  rotation?: Vec3;
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <cylinderGeometry args={args} />
      <meshStandardMaterial
        color={color}
        roughness={0.7}
        emissive={emissive ?? "#000000"}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

function Glass({
  position,
  size,
  opacity = 0.25,
}: {
  position: Vec3;
  size: Vec3;
  opacity?: number;
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color="#a9c9d0"
        transparent
        opacity={opacity}
        roughness={0.05}
        metalness={0.3}
        depthWrite={false}
      />
    </mesh>
  );
}

function Plant({ position, scale = 1 }: { position: Vec3; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <Cyl position={[0, 0.2, 0]} args={[0.2, 0.15, 0.4, 10]} color="#8a7b69" />
      <mesh position={[0, 0.7, 0]} castShadow>
        <icosahedronGeometry args={[0.32, 1]} />
        <meshStandardMaterial color="#5f7a55" roughness={0.9} />
      </mesh>
      <mesh position={[0.14, 0.98, 0.05]} castShadow>
        <icosahedronGeometry args={[0.22, 1]} />
        <meshStandardMaterial color="#7c9468" roughness={0.9} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Building exterior                                                   */
/* ------------------------------------------------------------------ */

function ClickableWindow({
  position,
  size,
  selected,
  lit,
  label,
  onClick,
}: {
  position: Vec3;
  size: Vec3;
  selected: boolean;
  lit: boolean;
  label: string;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  useEffect(
    () => () => {
      document.body.style.cursor = "";
    },
    [],
  );

  const active = selected || hovered;
  return (
    <mesh
      position={position}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "";
      }}
    >
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={active ? "#e5bf7d" : lit ? "#f1d49a" : "#809e9d"}
        emissive={selected ? "#d19a43" : hovered ? "#c98f3c" : lit ? "#e0a850" : "#182b2e"}
        emissiveIntensity={selected ? 0.75 : hovered ? 0.55 : lit ? 0.85 : 0.12}
        metalness={0.22}
        roughness={0.3}
        transparent
        opacity={0.88}
      />
      {hovered && (
        <Html
          position={[0, 0.62, 0.1]}
          center
          distanceFactor={10}
          zIndexRange={[20, 0]}
          style={{ pointerEvents: "none" }}
        >
          <span className="unit-tooltip">{label}</span>
        </Html>
      )}
    </mesh>
  );
}

function Balcony({
  x,
  y,
  width,
  depth,
  style,
  cornerSide,
}: {
  x: number;
  y: number;
  width: number;
  depth: number;
  style: "juliet" | "standard" | "wide" | "corner";
  cornerSide: -1 | 1;
}) {
  const frontZ = FRONT_Z + depth;
  const sideX = x + (width / 2) * cornerSide;
  return (
    <group>
      {style !== "juliet" && (
        <Block
          position={[x, y + 0.08, FRONT_Z + depth / 2]}
          size={[width, 0.15, depth]}
          color="#c7c2b7"
        />
      )}
      <Block position={[x, y + 0.54, frontZ]} size={[width, 0.07, 0.07]} color="#777f7b" />
      <Block position={[x - width / 2, y + 0.34, frontZ]} size={[0.07, 0.43, 0.07]} color="#777f7b" />
      <Block position={[x + width / 2, y + 0.34, frontZ]} size={[0.07, 0.43, 0.07]} color="#777f7b" />
      <Block position={[x, y + 0.34, frontZ]} size={[width - 0.2, 0.36, 0.035]} color="#b4c3bb" />
      {style === "corner" && (
        <Block
          position={[sideX, y + 0.34, FRONT_Z + depth / 2]}
          size={[0.07, 0.43, depth]}
          color="#777f7b"
        />
      )}
      {style !== "juliet" && (
        <>
          <Block
            position={[x - width * 0.28, y + 0.2, FRONT_Z + depth / 2]}
            size={[0.58, 0.22, 0.28]}
            color="#827d6d"
          />
          <Block
            position={[x - width * 0.36, y + 0.38, FRONT_Z + depth / 2]}
            size={[0.12, 0.24, 0.12]}
            color="#72836b"
          />
          <Block
            position={[x - width * 0.2, y + 0.36, FRONT_Z + depth / 2]}
            size={[0.13, 0.2, 0.12]}
            color="#819175"
          />
          <Block
            position={[x - width * 0.06, y + 0.39, FRONT_Z + depth / 2]}
            size={[0.1, 0.26, 0.1]}
            color="#687e66"
          />
        </>
      )}
    </group>
  );
}

function Tree({
  x,
  z,
  y = 0,
  planter = true,
  scale = 1,
}: {
  x: number;
  z: number;
  y?: number;
  planter?: boolean;
  scale?: number;
}) {
  return (
    <group position={[x, y, z]} scale={scale}>
      {planter && <Block position={[0, 0.18, 0]} size={[1.2, 0.36, 1.2]} color="#777b6e" />}
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 1.7, 7]} />
        <meshStandardMaterial color="#766856" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.1, 0]} castShadow>
        <icosahedronGeometry args={[0.9, 1]} />
        <meshStandardMaterial color="#687963" roughness={0.9} />
      </mesh>
      <mesh position={[-0.42, 1.88, 0.12]} castShadow>
        <icosahedronGeometry args={[0.58, 1]} />
        <meshStandardMaterial color="#7c8b70" roughness={0.9} />
      </mesh>
      <mesh position={[0.4, 1.9, -0.08]} castShadow>
        <icosahedronGeometry args={[0.56, 1]} />
        <meshStandardMaterial color="#586d55" roughness={0.9} />
      </mesh>
    </group>
  );
}

function StreetLamp({ x, z, night }: { x: number; z: number; night: boolean }) {
  return (
    <group position={[x, -0.3, z]}>
      <Cyl position={[0, 1.6, 0]} args={[0.05, 0.07, 3.2, 8]} color="#2f3430" />
      <Block position={[0, 3.2, 0.25]} size={[0.12, 0.08, 0.6]} color="#2f3430" />
      <Block
        position={[0, 3.12, 0.5]}
        size={[0.3, 0.08, 0.3]}
        color="#f3e3c3"
        emissive="#ffcf85"
        emissiveIntensity={night ? 2 : 0.1}
      />
      {night && <pointLight position={[0, 3, 0.5]} intensity={6} distance={11} color="#ffcf8a" />}
    </group>
  );
}

function Car({
  x,
  z,
  color,
  night,
  rotation = 0,
}: {
  x: number;
  z: number;
  color: string;
  night: boolean;
  rotation?: number;
}) {
  const wheels: Vec3[] = [
    [0.7, 0.16, 0.5],
    [-0.7, 0.16, 0.5],
    [0.7, 0.16, -0.5],
    [-0.7, 0.16, -0.5],
  ];
  return (
    <group position={[x, -0.32, z]} rotation={[0, rotation, 0]}>
      <Block position={[0, 0.4, 0]} size={[2.2, 0.42, 1]} color={color} />
      <Block position={[-0.1, 0.78, 0]} size={[1.1, 0.36, 0.9]} color="#2b3238" />
      <Block
        position={[1.1, 0.42, 0.3]}
        size={[0.04, 0.1, 0.2]}
        color="#fff5d6"
        emissive="#fff0b8"
        emissiveIntensity={night ? 2.5 : 0.2}
      />
      <Block
        position={[1.1, 0.42, -0.3]}
        size={[0.04, 0.1, 0.2]}
        color="#fff5d6"
        emissive="#fff0b8"
        emissiveIntensity={night ? 2.5 : 0.2}
      />
      {wheels.map((wheel, index) => (
        <Cyl
          key={index}
          position={wheel}
          rotation={[Math.PI / 2, 0, 0]}
          args={[0.2, 0.2, 0.14, 14]}
          color="#1b1d1f"
        />
      ))}
    </group>
  );
}

function Environs({ night, grass }: { night: boolean; grass: string }) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.38, 0]} receiveShadow>
        <circleGeometry args={[70, 64]} />
        <meshStandardMaterial color={grass} roughness={1} />
      </mesh>
      <Block position={[0, -0.33, 5.35]} size={[2.2, 0.05, 1.3]} color="#b9b4a8" />
      <Block position={[0, -0.34, 6.8]} size={[80, 0.06, 1.6]} color="#9a978e" />
      <Block position={[0, -0.35, 9.6]} size={[80, 0.05, 3.6]} color="#4a4d4f" />
      {Array.from({ length: 14 }, (_, index) => (
        <Block
          key={index}
          position={[-26 + index * 4, -0.32, 9.6]}
          size={[1.8, 0.01, 0.1]}
          color="#d8d4c4"
        />
      ))}
      <Tree x={-10} z={5.2} y={-0.36} planter={false} scale={1.1} />
      <Tree x={10} z={5.2} y={-0.36} planter={false} scale={1.1} />
      <Tree x={-13} z={-1} y={-0.36} planter={false} scale={1.3} />
      <Tree x={13} z={-1} y={-0.36} planter={false} scale={1.3} />
      <Tree x={-9} z={-7} y={-0.36} planter={false} scale={1.2} />
      <Tree x={9} z={-7} y={-0.36} planter={false} scale={1.2} />
      <StreetLamp x={-8} z={6.4} night={night} />
      <StreetLamp x={8} z={6.4} night={night} />
      <Car x={-6} z={9.6} color="#7b8fa0" night={night} />
      <Car x={8} z={10.4} color="#b2503f" night={night} rotation={Math.PI} />
    </group>
  );
}

function Roof({ y }: { y: number }) {
  return (
    <group>
      <Block position={[0, y + 0.12, -2.8]} size={[11.65, 0.24, 0.12]} color="#b9b4a8" />
      <Block position={[-5.77, y + 0.12, 0]} size={[0.12, 0.24, 5.7]} color="#b9b4a8" />
      <Block position={[5.77, y + 0.12, 0]} size={[0.12, 0.24, 5.7]} color="#b9b4a8" />
      <Block position={[-5.3, y + 0.12, 2.8]} size={[0.9, 0.24, 0.12]} color="#b9b4a8" />
      <Block position={[5.3, y + 0.12, 2.8]} size={[0.9, 0.24, 0.12]} color="#b9b4a8" />
    </group>
  );
}

function RooftopPenthouse({
  x,
  y,
  home,
  selected,
  night,
  onSelect,
}: {
  x: number;
  y: number;
  home: (typeof buildingConcept.rooftopApartments)[number];
  selected: boolean;
  night: boolean;
  onSelect: () => void;
}) {
  const shellWidth = 3.7 * home.interiorScale[0];
  const shellDepth = 3.4 * home.interiorScale[1];
  const frontZ = shellDepth / 2;
  const terraceCenterZ = frontZ + home.balconyDepth / 2;
  const terraceEdgeZ = frontZ + home.balconyDepth;
  return (
    <group position={[x, y, 0]}>
      <Block
        position={[0, 0.08, -0.05]}
        size={[shellWidth + 0.2, 0.16, shellDepth + 0.2]}
        color="#c7c2b7"
      />
      <Block position={[0, 1.12, -shellDepth / 2]} size={[shellWidth, 2.05, 0.14]} color="#aaa69d" />
      <Block position={[-shellWidth / 2, 1.12, -0.05]} size={[0.14, 2.05, shellDepth]} color="#aaa69d" />
      <Block position={[shellWidth / 2, 1.12, -0.05]} size={[0.14, 2.05, shellDepth]} color="#aaa69d" />
      <Glass position={[0, 1.18, frontZ]} size={[shellWidth - 0.25, 1.62, 0.04]} opacity={night ? 0.38 : 0.48} />
      <Block position={[0, 0.34, frontZ + 0.04]} size={[shellWidth - 0.1, 0.08, 0.1]} color="#898a80" />
      <Block position={[0, 1.96, frontZ + 0.04]} size={[shellWidth - 0.1, 0.08, 0.1]} color="#898a80" />
      <Block position={[-shellWidth / 2 + 0.12, 1.15, frontZ + 0.04]} size={[0.08, 1.7, 0.1]} color="#898a80" />
      <Block position={[shellWidth / 2 - 0.12, 1.15, frontZ + 0.04]} size={[0.08, 1.7, 0.1]} color="#898a80" />
      <Block
        position={[0, 2.18, -0.05]}
        size={[shellWidth + 0.35, 0.18, shellDepth + 0.35]}
        color="#c7c2b7"
      />

      <Block
        position={[0, 0.1, terraceCenterZ]}
        size={[home.balconyWidth, 0.16, home.balconyDepth]}
        color="#c7c2b7"
      />
      <Glass
        position={[0, 0.5, terraceEdgeZ]}
        size={[home.balconyWidth - 0.15, 0.72, 0.035]}
        opacity={0.3}
      />
      <Block
        position={[0, 0.88, terraceEdgeZ]}
        size={[home.balconyWidth, 0.06, 0.07]}
        color="#777f7b"
      />
      <Block
        position={[-home.balconyWidth / 2, 0.48, terraceCenterZ]}
        size={[0.06, 0.78, home.balconyDepth]}
        color="#777f7b"
      />
      <Block
        position={[home.balconyWidth / 2, 0.48, terraceCenterZ]}
        size={[0.06, 0.78, home.balconyDepth]}
        color="#777f7b"
      />
      <Plant position={[-home.balconyWidth * 0.36, 0.18, frontZ + 0.35]} scale={0.42} />
      <Plant position={[home.balconyWidth * 0.36, 0.18, frontZ + 0.35]} scale={0.36} />
      <Block position={[0, 0.35, terraceCenterZ]} size={[0.9, 0.12, 0.55]} color="#827d6d" />
      <ClickableWindow
        position={[0, 1.15, frontZ + 0.08]}
        size={[home.windowWidth, 1.15, 0.08]}
        selected={selected}
        lit={night}
        label={`${home.code} · ${home.name}`}
        onClick={onSelect}
      />
    </group>
  );
}

function SideFacadeWindows({ side, night }: { side: -1 | 1; night: boolean }) {
  return (
    <group>
      {Array.from({ length: FLOOR_COUNT }, (_, floor) =>
        [-1.35, 1.35].map((z, windowIndex) => {
          const y = floor * FLOOR_HEIGHT;
          const lit = night && (floor * 3 + windowIndex * 2 + side) % 4 !== 0;
          const x = side * 5.84;
          return (
            <group key={`${floor}-${windowIndex}`}>
              <Glass position={[x, y + 0.63, z]} size={[0.035, 0.68, 1.02]} opacity={night ? 0.34 : 0.38} />
              <Block
                position={[x + side * 0.025, y + 0.63, z]}
                size={[0.02, 0.58, 0.92]}
                color={lit ? "#f1d49a" : "#809e9d"}
                emissive={lit ? "#e0a850" : "#182b2e"}
                emissiveIntensity={lit ? 0.65 : 0.08}
              />
              <Block position={[x + side * 0.04, y + 0.99, z]} size={[0.08, 0.06, 1.12]} color="#8f887b" />
              <Block position={[x + side * 0.04, y + 0.27, z]} size={[0.08, 0.06, 1.12]} color="#8f887b" />
              {[-0.56, 0.56].map((offset) => (
                <Block
                  key={offset}
                  position={[x + side * 0.04, y + 0.63, z + offset]}
                  size={[0.08, 0.72, 0.06]}
                  color="#8f887b"
                />
              ))}
            </group>
          );
        }),
      )}
    </group>
  );
}

function RearFacadeWindows({ night }: { night: boolean }) {
  return (
    <group>
      {Array.from({ length: FLOOR_COUNT }, (_, floor) =>
        APARTMENT_X.map((x, index) => {
          const y = floor * FLOOR_HEIGHT;
          const z = -2.86;
          const lit = night && (floor * 5 + index * 3) % 4 !== 1;
          return (
            <group key={`${floor}-${index}`}>
              <Glass position={[x, y + 0.63, z]} size={[1.45, 0.68, 0.035]} opacity={night ? 0.34 : 0.38} />
              <Block
                position={[x, y + 0.63, z - 0.025]}
                size={[1.34, 0.58, 0.02]}
                color={lit ? "#f1d49a" : "#809e9d"}
                emissive={lit ? "#e0a850" : "#182b2e"}
                emissiveIntensity={lit ? 0.65 : 0.08}
              />
              <Block position={[x, y + 0.99, z - 0.05]} size={[1.54, 0.06, 0.08]} color="#8f887b" />
              <Block position={[x, y + 0.27, z - 0.05]} size={[1.54, 0.06, 0.08]} color="#8f887b" />
              {[-0.75, 0.75].map((offset) => (
                <Block
                  key={offset}
                  position={[x + offset, y + 0.63, z - 0.05]}
                  size={[0.06, 0.72, 0.08]}
                  color="#8f887b"
                />
              ))}
              <Block position={[x, y + 0.63, z - 0.06]} size={[0.045, 0.64, 0.08]} color="#8f887b" />
            </group>
          );
        }),
      )}
    </group>
  );
}

function Building({
  onSelectUnit,
  selectedUnit,
  night,
}: {
  onSelectUnit: (unit: SelectedUnit) => void;
  selectedUnit: SelectedUnit | null;
  night: boolean;
}) {
  const buildingHeight = FLOOR_COUNT * FLOOR_HEIGHT;
  const units = Array.from({ length: FLOOR_COUNT * APARTMENT_COUNT }, (_, index) => {
    const floor = Math.floor(index / APARTMENT_COUNT) + 1;
    const apartment = (index % APARTMENT_COUNT) + 1;
    const x = APARTMENT_X[apartment - 1];
    const y = (floor - 1) * FLOOR_HEIGHT;
    return { floor, apartment, x, y };
  });

  return (
    <group>
      {/* A slim glazed circulation spine and warm podium accents give the tower a clearer hierarchy. */}
      <Block position={[0, buildingHeight / 2, -2.72]} size={[11.5, buildingHeight, 0.24]} color="#bcb8ae" />
      <Block position={[-5.7, buildingHeight / 2, 0]} size={[0.24, buildingHeight, 5.5]} color="#a9a69d" />
      <Block position={[5.7, buildingHeight / 2, 0]} size={[0.24, buildingHeight, 5.5]} color="#a9a69d" />
      <Block position={[0, buildingHeight + 0.12, 0]} size={[11.65, 0.24, 5.7]} color="#a39f95" />
      <Block position={[-5.08, 0.6, FRONT_Z + 0.16]} size={[0.42, 1.2, 0.16]} color="#b49e80" />
      <Block position={[5.08, 0.6, FRONT_Z + 0.16]} size={[0.42, 1.2, 0.16]} color="#b49e80" />
      <Block position={[0, 1.1, FRONT_Z + 0.27]} size={[11.4, 0.08, 0.12]} color="#746d5f" />
      <Block position={[0, buildingHeight / 2, FRONT_Z + 0.14]} size={[0.94, buildingHeight - 0.5, 0.12]} color="#797b74" />
      {Array.from({ length: FLOOR_COUNT }, (_, index) => {
        const floorY = index * FLOOR_HEIGHT;
        const lit = night && index % 3 !== 1;
        return (
          <group key={`core-window-${index}`}>
            <Glass position={[0, floorY + 0.62, FRONT_Z + 0.22]} size={[0.62, 0.72, 0.035]} opacity={night ? 0.34 : 0.38} />
            <Block
              position={[0, floorY + 0.62, FRONT_Z + 0.25]}
              size={[0.56, 0.64, 0.025]}
              color={lit ? "#f1d49a" : "#809e9d"}
              emissive={lit ? "#e0a850" : "#182b2e"}
              emissiveIntensity={lit ? 0.65 : 0.08}
            />
          </group>
        );
      })}
      <Block position={[-5.48, buildingHeight / 2, FRONT_Z + 0.17]} size={[0.3, buildingHeight, 0.24]} color="#817564" />
      <Block position={[5.48, buildingHeight / 2, FRONT_Z + 0.17]} size={[0.3, buildingHeight, 0.24]} color="#817564" />
      <SideFacadeWindows side={-1} night={night} />
      <SideFacadeWindows side={1} night={night} />
      <RearFacadeWindows night={night} />
      <Block position={[0, -0.18, 0]} size={[15.4, 0.36, 9.4]} color="#888d84" />
      <Block position={[0, 0.025, 4.25]} size={[5.2, 0.05, 1.3]} color="#aaa99f" />
      <Block position={[-5.2, 0.05, 3.95]} size={[2.3, 0.1, 1.5]} color="#777c6e" />
      <Block position={[5.2, 0.05, 3.95]} size={[2.3, 0.1, 1.5]} color="#777c6e" />
      <Block position={[0, 0.05, -3.72]} size={[10.8, 0.1, 1.2]} color="#777c6e" />
      <Tree x={-6.1} z={3.5} />
      <Tree x={6.1} z={3.5} />
      <Tree x={-6.2} z={-3.1} />
      <Tree x={6.2} z={-3.1} />
      <Roof y={buildingHeight} />

      {Array.from({ length: FLOOR_COUNT + 1 }, (_, floor) => (
        <Block
          key={`slab-${floor}`}
          position={[0, floor * FLOOR_HEIGHT, 0]}
          size={[11.5, 0.16, 5.55]}
          color={floor === 0 ? "#9e9b91" : "#d8d2c7"}
        />
      ))}

      {APARTMENT_X.map((x, index) => (
        <Block
          key={`column-${index}`}
          position={[x - UNIT_WIDTH / 2, buildingHeight / 2, FRONT_Z]}
          size={[0.14, buildingHeight, 0.2]}
          color="#9d978b"
        />
      ))}

      {units.map((unit) => {
        const lit = night && (unit.floor * 5 + unit.apartment * 3) % 4 !== 0;
        const home = buildingConcept.apartmentTypes[unit.apartment - 1];
        const frameWidth = home.windowWidth + 0.16;
        return (
          <group key={`${unit.floor}-${unit.apartment}`}>
            <Block
              position={[unit.x, unit.y + 0.98, FRONT_Z]}
              size={[UNIT_WIDTH, 0.11, 0.18]}
              color={unit.floor === 1 ? "#c4b397" : "#e0dbd1"}
            />
            <Block
              position={[unit.x - 0.76, unit.y + 0.48, FRONT_Z]}
              size={[0.43, 0.84, 0.12]}
              color="#a89983"
            />
            <Block position={[unit.x, unit.y + 1.03, FRONT_Z + 0.1]} size={[frameWidth, 0.08, 0.12]} color="#898a80" />
            <Block
              position={[unit.x - frameWidth / 2, unit.y + 0.65, FRONT_Z + 0.1]}
              size={[0.08, 0.82, 0.12]}
              color="#898a80"
            />
            <Block
              position={[unit.x + frameWidth / 2, unit.y + 0.65, FRONT_Z + 0.1]}
              size={[0.08, 0.82, 0.12]}
              color="#898a80"
            />
            <Block position={[unit.x, unit.y + 0.27, FRONT_Z + 0.1]} size={[frameWidth, 0.08, 0.12]} color="#898a80" />
            <ClickableWindow
              position={[unit.x, unit.y + 0.65, FRONT_Z + 0.06]}
              size={[home.windowWidth, 0.72, 0.08]}
              selected={selectedUnit?.kind === "apartment" && selectedUnit.floor === unit.floor && selectedUnit.apartment === unit.apartment}
              lit={lit}
              label={`Floor ${unit.floor} · Home ${unit.apartment} · Type ${home.code}`}
              onClick={() => onSelectUnit({ floor: unit.floor, apartment: unit.apartment, kind: "apartment" })}
            />
            <Balcony
              x={unit.x}
              y={unit.y}
              width={home.balconyWidth}
              depth={home.balconyDepth}
              style={home.balconyStyle}
              cornerSide={unit.apartment === 1 ? -1 : 1}
            />
          </group>
        );
      })}

      {buildingConcept.rooftopApartments.map((home) => (
        <RooftopPenthouse
          key={home.code}
          x={PENTHOUSE_X[home.number - 1]}
          y={buildingHeight + 0.24}
          home={home}
          selected={selectedUnit?.kind === "penthouse" && selectedUnit.apartment === home.number}
          night={night}
          onSelect={() => onSelectUnit({
            floor: buildingConcept.floors,
            apartment: home.number,
            kind: "penthouse",
          })}
        />
      ))}

      <group position={[0, 0, FRONT_Z + 0.15]}>
        <Block position={[0, 1.42, 0.5]} size={[3.2, 0.2, 1.35]} color="#5e625a" />
        <Block position={[0, 1.3, 0.5]} size={[2.8, 0.06, 1.18]} color="#b49e80" />
        <Block position={[0, 0.68, 0]} size={[1.45, 1.28, 0.2]} color="#716f66" />
        <Block
          position={[0, 0.64, 0.1]}
          size={[0.52, 1.02, 0.04]}
          color="#9bbaa9"
          emissive="#ffd9a0"
          emissiveIntensity={night ? 0.9 : 0}
        />
        <Block position={[-1.02, 0.64, 0]} size={[0.18, 1.28, 0.25]} color="#aaa69d" />
        <Block position={[1.02, 0.64, 0]} size={[0.18, 1.28, 0.25]} color="#aaa69d" />
        <Block position={[-1.3, 0.7, 0.1]} size={[0.08, 1.42, 0.18]} color="#b49e80" />
        <Block position={[1.3, 0.7, 0.1]} size={[0.08, 1.42, 0.18]} color="#b49e80" />
        {night && <pointLight position={[0, 1.1, 0.9]} intensity={3} distance={6} color="#ffd9a0" />}
      </group>
      <Block position={[0, 0.035, 4.72]} size={[4.2, 0.07, 0.1]} color="#c3bcae" />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Apartment interior                                                  */
/* ------------------------------------------------------------------ */

function RoomLabel({ children, position }: { children: string; position: Vec3 }) {
  return (
    <Html position={position} center distanceFactor={10} style={{ pointerEvents: "none" }}>
      <span className="plan-room-label">{children}</span>
    </Html>
  );
}

const BOOK_COLORS = ["#a8523f", "#4f6b78", "#d9c9a3", "#6d7d5a"];

function LivingRoom({
  night,
  light,
  secondBedroom,
}: {
  night: boolean;
  light: number;
  secondBedroom: boolean;
}) {
  return (
    <group>
      <Block position={[-1.675, 0.03, -0.65]} size={[4.05, 0.02, 4.1]} color="#b98d5f" />
      {Array.from({ length: 9 }, (_, index) => (
        <Block
          key={index}
          position={[-3.45 + index * 0.45, 0.042, -0.65]}
          size={[0.012, 0.01, 4.1]}
          color="#a37a4f"
        />
      ))}
      <Block position={[-1.9, 0.05, -0.15]} size={[2.7, 0.02, 1.9]} color="#7d8c88" />
      <Block position={[-1.9, 0.062, -0.15]} size={[2.4, 0.012, 1.6]} color="#a9b5b0" />

      {/* sofa */}
      <Block position={[-1.9, 0.24, 0.7]} size={[2.4, 0.38, 0.9]} color="#5f7a78" />
      <Block position={[-1.9, 0.66, 1.08]} size={[2.4, 0.52, 0.18]} color="#5f7a78" />
      <Block position={[-3.1, 0.5, 0.7]} size={[0.2, 0.55, 0.9]} color="#557270" />
      <Block position={[-0.7, 0.5, 0.7]} size={[0.2, 0.55, 0.9]} color="#557270" />
      <Block position={[-2.5, 0.5, 0.62]} size={[1.05, 0.14, 0.68]} color="#6f8c89" />
      <Block position={[-1.3, 0.5, 0.62]} size={[1.05, 0.14, 0.68]} color="#6f8c89" />
      <Block position={[-2.85, 0.68, 0.62]} size={[0.32, 0.34, 0.12]} color="#d0a45f" rotation={[0, 0, 0.3]} />
      <Block position={[-0.95, 0.68, 0.62]} size={[0.32, 0.34, 0.12]} color="#b5c4bf" rotation={[0, 0, -0.25]} />

      {/* coffee table */}
      <Block position={[-1.9, 0.17, -0.45]} size={[0.9, 0.3, 0.4]} color="#8a6d4a" />
      <Block position={[-1.9, 0.34, -0.45]} size={[1.1, 0.06, 0.6]} color="#c8a97a" />
      <Block position={[-2.15, 0.39, -0.4]} size={[0.4, 0.05, 0.28]} color="#a8523f" />
      <Block position={[-2.15, 0.44, -0.4]} size={[0.34, 0.04, 0.24]} color="#d9d0c0" />
      <Cyl position={[-1.6, 0.47, -0.5]} args={[0.07, 0.09, 0.22, 10]} color="#d6cdbf" />

      {!secondBedroom && (
        <>
          {/* media wall */}
          <Block position={[-1.9, 0.24, -2.4]} size={[2.3, 0.42, 0.42]} color="#8f7456" />
          <Block position={[-1.9, 1.05, -2.56]} size={[1.6, 0.9, 0.05]} color="#14171a" />
          <Block
            position={[-1.9, 1.05, -2.53]}
            size={[1.5, 0.8, 0.02]}
            color="#0f1316"
            emissive="#4c7fc2"
            emissiveIntensity={night ? 0.7 : 0.08}
          />
          <Block position={[-1.9, 0.52, -2.4]} size={[1, 0.08, 0.1]} color="#222" />

          {/* bookshelf */}
          <Block position={[-3.58, 0.95, -1.2]} size={[0.05, 1.9, 1.5]} color="#8a6d4a" />
          <Block position={[-3.45, 0.95, -1.95]} size={[0.3, 1.9, 0.05]} color="#8a6d4a" />
          <Block position={[-3.45, 0.95, -0.45]} size={[0.3, 1.9, 0.05]} color="#8a6d4a" />
          {[0.1, 0.7, 1.3, 1.9].map((boardY, row) => (
            <group key={boardY}>
              <Block position={[-3.45, boardY, -1.2]} size={[0.3, 0.05, 1.5]} color="#8a6d4a" />
              {row < 3 &&
                Array.from({ length: 6 }, (_, index) => (
                  <Block
                    key={index}
                    position={[-3.45, boardY + 0.21 + (index % 3) * 0.02, -1.8 + index * 0.24]}
                    size={[0.2, 0.32 + (index % 3) * 0.04, 0.1]}
                    color={BOOK_COLORS[(index + row) % BOOK_COLORS.length]}
                  />
                ))}
            </group>
          ))}
        </>
      )}

      {/* floor lamp + plants */}
      <Cyl position={[-0.2, 0.03, 0.9]} args={[0.18, 0.18, 0.05, 16]} color="#2b2b2b" />
      <Cyl position={[-0.2, 0.8, 0.9]} args={[0.025, 0.025, 1.6, 8]} color="#2b2b2b" />
      <Cyl
        position={[-0.2, 1.7, 0.9]}
        args={[0.2, 0.28, 0.32, 16]}
        color="#f3e3c3"
        emissive="#ffcf85"
        emissiveIntensity={night ? 1.2 : 0.15}
      />
      {!secondBedroom && (
        <>
          <Plant position={[-3.3, 0.02, -2.4]} scale={0.9} />
          <Plant position={[-0.1, 0.02, -2.4]} scale={1.1} />
        </>
      )}

      <pointLight position={[-1.9, 2.4, -0.2]} intensity={light} distance={9} color="#ffd9a0" />
    </group>
  );
}

function Kitchen({ night, light }: { night: boolean; light: number }) {
  return (
    <group>
      <Block position={[2.02, 0.03, -1.83]} size={[3.3, 0.02, 1.75]} color="#d9d6cf" />

      {/* back run */}
      <Block position={[1.8, 0.27, -2.3]} size={[2.4, 0.54, 0.6]} color="#4f5b5a" />
      <Block position={[1.8, 0.57, -2.3]} size={[2.45, 0.06, 0.64]} color="#e9e6df" />
      <Block position={[1.8, 1.0, -2.62]} size={[2.4, 0.8, 0.03]} color="#cfd6d3" />
      <Block position={[1.8, 1.75, -2.5]} size={[2.4, 0.6, 0.3]} color="#d8d2c5" />
      <Block position={[3.3, 0.85, -2.25]} size={[0.6, 1.7, 0.62]} color="#c9ced0" />
      <Block position={[3.02, 1.1, -1.92]} size={[0.03, 0.5, 0.04]} color="#8d9496" />

      {/* sink + cooktop */}
      <Block position={[1.3, 0.595, -2.3]} size={[0.6, 0.01, 0.4]} color="#8fa0a3" />
      <Cyl position={[1.3, 0.75, -2.5]} args={[0.02, 0.02, 0.3, 8]} color="#9aa5a7" />
      <Block position={[1.3, 0.9, -2.42]} size={[0.03, 0.03, 0.2]} color="#9aa5a7" />
      <Block position={[2.35, 0.595, -2.3]} size={[0.6, 0.01, 0.45]} color="#1d2124" />
      {[
        [-0.14, -0.1],
        [0.14, -0.1],
        [-0.14, 0.1],
        [0.14, 0.1],
      ].map(([dx, dz]) => (
        <Cyl
          key={`${dx}${dz}`}
          position={[2.35 + dx, 0.605, -2.3 + dz]}
          args={[0.08, 0.08, 0.012, 16]}
          color="#3a4044"
        />
      ))}
      <Block position={[2.35, 1.3, -2.45]} size={[0.7, 0.12, 0.4]} color="#9aa1a1" />

      {/* island */}
      <Block position={[2, 0.27, -1.3]} size={[2, 0.54, 0.5]} color="#4f5b5a" />
      <Block position={[2, 0.57, -1.3]} size={[2.1, 0.06, 0.62]} color="#e9e6df" />
      <Cyl position={[2.4, 0.64, -1.3]} args={[0.14, 0.09, 0.08, 12]} color="#d9a35a" />
      {[1.5, 2.5].map((x) => (
        <group key={x}>
          <Cyl position={[x, 0.5, -0.78]} args={[0.15, 0.15, 0.06, 16]} color="#c8a97a" />
          <Cyl position={[x, 0.25, -0.78]} args={[0.03, 0.03, 0.5, 8]} color="#2b2b2b" />
        </group>
      ))}

      {/* pendants */}
      {[1.6, 2.4].map((x) => (
        <group key={x}>
          <Cyl position={[x, 2.55, -1.3]} args={[0.008, 0.008, 0.7, 6]} color="#222" />
          <Cyl
            position={[x, 2.15, -1.3]}
            args={[0.05, 0.2, 0.22, 16]}
            color="#e8e0d0"
            emissive="#ffc27a"
            emissiveIntensity={night ? 1.5 : 0.2}
          />
        </group>
      ))}
      <pointLight position={[2, 2, -1.4]} intensity={light * 0.8} distance={7} color="#ffd9a0" />
    </group>
  );
}

function Bedroom({ night, light }: { night: boolean; light: number }) {
  return (
    <group>
      <Block position={[2.02, 0.03, 0.22]} size={[3.3, 0.02, 2.35]} color="#c4a37a" />
      <Block position={[1.8, 0.05, 0.3]} size={[2.8, 0.02, 1.9]} color="#9fb0aa" />

      {/* bed */}
      <Block position={[1.55, 0.2, 0.3]} size={[1.9, 0.26, 1.45]} color="#7d6a55" />
      <Block position={[1.6, 0.42, 0.3]} size={[1.8, 0.18, 1.35]} color="#eee8dd" />
      <Block position={[1.95, 0.52, 0.3]} size={[1.1, 0.06, 1.4]} color="#8da2a0" />
      <Block position={[2.35, 0.54, 0.3]} size={[0.28, 0.07, 1.42]} color="#c4a37a" />
      <Block position={[0.95, 0.57, 0]} size={[0.38, 0.12, 0.55]} color="#f4efe6" />
      <Block position={[0.95, 0.57, 0.6]} size={[0.38, 0.12, 0.55]} color="#f4efe6" />
      <Block position={[0.52, 0.65, 0.3]} size={[0.1, 1, 1.6]} color="#6e5c49" />

      {/* nightstands + lamps */}
      {[-0.68, 1.2].map((z) => (
        <group key={z}>
          <Block position={[0.8, 0.2, z]} size={[0.4, 0.4, 0.36]} color="#a89983" />
          <Cyl position={[0.8, 0.5, z]} args={[0.03, 0.03, 0.2, 8]} color="#2b2b2b" />
          <Cyl
            position={[0.8, 0.68, z]}
            args={[0.09, 0.13, 0.18, 12]}
            color="#f3e3c3"
            emissive="#ffcf85"
            emissiveIntensity={night ? 1.4 : 0.15}
          />
        </group>
      ))}

      {/* wardrobe */}
      <Block position={[3.4, 1, -0.55]} size={[0.42, 2, 1.2]} color="#a89983" />
      <Block position={[3.18, 1, -0.55]} size={[0.02, 1.9, 0.02]} color="#7d6f5c" />
      <Block position={[3.18, 1, -0.62]} size={[0.03, 0.3, 0.03]} color="#5d5446" />
      <Block position={[3.18, 1, -0.48]} size={[0.03, 0.3, 0.03]} color="#5d5446" />

      {/* reading chair + window */}
      <Block position={[3.05, 0.25, 0.8]} size={[0.6, 0.4, 0.6]} color="#c9b79a" />
      <Block position={[3.3, 0.55, 0.8]} size={[0.12, 0.6, 0.6]} color="#c9b79a" />
      <Glass position={[3.72, 1.42, 0.715]} size={[0.04, 2.7, 1.27]} />
      <Block position={[3.72, 1.42, 0.715]} size={[0.06, 2.7, 0.05]} color="#898a80" />
      <Block position={[3.72, 1, 0.715]} size={[0.06, 0.05, 1.27]} color="#898a80" />

      <pointLight position={[1.7, 2.3, 0.3]} intensity={light * 0.7} distance={7} color="#ffd9a0" />
    </group>
  );
}

function SecondBedroom({ night, light }: { night: boolean; light: number }) {
  return (
    <group>
      <Block position={[-2.35, 0.03, -1.45]} size={[2.7, 0.02, 2.4]} color="#b9a98e" />
      <Block position={[-0.92, 1.25, -1.4]} size={[0.1, 2.5, 2.5]} color="#c3bcae" />
      <Glass position={[-2.35, 1.35, -2.62]} size={[1.4, 1.1, 0.04]} />
      <Block position={[-2.35, 1.92, -2.59]} size={[1.48, 0.06, 0.08]} color="#898a80" />
      <Block position={[-2.35, 0.78, -2.59]} size={[1.48, 0.06, 0.08]} color="#898a80" />
      <Block position={[-3.09, 1.35, -2.59]} size={[0.06, 1.2, 0.08]} color="#898a80" />
      <Block position={[-1.61, 1.35, -2.59]} size={[0.06, 1.2, 0.08]} color="#898a80" />
      <Block position={[-2.35, 0.2, -1.45]} size={[1.8, 0.28, 1.45]} color="#7d6a55" />
      <Block position={[-2.35, 0.43, -1.45]} size={[1.72, 0.18, 1.36]} color="#eee8dd" />
      <Block position={[-2.35, 0.54, -1.2]} size={[1.25, 0.06, 0.82]} color="#8da2a0" />
      <Block position={[-2.35, 0.67, -2.19]} size={[1.88, 0.95, 0.12]} color="#6e5c49" />
      {[-3.5, -1.2].map((x) => (
        <group key={x}>
          <Block position={[x, 0.2, -1.45]} size={[0.36, 0.4, 0.38]} color="#a89983" />
          <Cyl
            position={[x, 0.62, -1.45]}
            args={[0.08, 0.1, 0.16, 12]}
            color="#f3e3c3"
            emissive="#ffcf85"
            emissiveIntensity={night ? 1.2 : 0.15}
          />
          <pointLight position={[x, 0.8, -1.45]} intensity={light * 0.25} distance={3} color="#ffd9a0" />
        </group>
      ))}
      <Block position={[-0.77, 1, -1.35]} size={[0.32, 2, 1.1]} color="#a89983" />
      <pointLight position={[-2.35, 2.3, -1.45]} intensity={light * 0.6} distance={6} color="#ffd9a0" />
    </group>
  );
}

function Terrace() {
  return (
    <group>
      <Block position={[0, 0.03, 2.1]} size={[7.4, 0.02, 1.4]} color="#8c7e6b" />
      <Glass position={[0, 0.5, 2.75]} size={[7.44, 0.8, 0.03]} opacity={0.28} />
      <Block position={[0, 0.92, 2.75]} size={[7.5, 0.05, 0.07]} color="#6e7470" />
      {[-3.7, -1.85, 0, 1.85, 3.7].map((x) => (
        <Block key={x} position={[x, 0.5, 2.75]} size={[0.06, 0.92, 0.06]} color="#6e7470" />
      ))}

      {/* bistro set */}
      <Cyl position={[-2.4, 0.45, 2.15]} args={[0.3, 0.3, 0.04, 18]} color="#d6cdbf" />
      <Cyl position={[-2.4, 0.22, 2.15]} args={[0.03, 0.03, 0.44, 8]} color="#2b2b2b" />
      <Block position={[-2.9, 0.15, 2.15]} size={[0.3, 0.3, 0.3]} color="#4f5b5a" />
      <Block position={[-3.05, 0.5, 2.15]} size={[0.04, 0.4, 0.34]} color="#4f5b5a" />
      <Block position={[-1.9, 0.15, 2.15]} size={[0.3, 0.3, 0.3]} color="#4f5b5a" />
      <Block position={[-1.75, 0.5, 2.15]} size={[0.04, 0.4, 0.34]} color="#4f5b5a" />

      {/* planter */}
      <Block position={[2.3, 0.2, 2.55]} size={[2.2, 0.3, 0.3]} color="#6f6a5c" />
      {["#5f7a55", "#7c9468", "#687963", "#7c8b70", "#586d55"].map((color, index) => (
        <mesh key={color} position={[1.5 + index * 0.4, 0.5, 2.55]} castShadow>
          <icosahedronGeometry args={[0.2 + (index % 2) * 0.04, 1]} />
          <meshStandardMaterial color={color} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function SelectedApartment({
  unit,
  timeOfDay,
}: {
  unit: SelectedUnit;
  timeOfDay: TimeOfDay;
}) {
  const apartment = useRef<Group>(null);
  const scale = useRef(0.34);
  const home = getConceptHome(unit);
  const hasSecondBedroom = typeof home.bedrooms === "number" && home.bedrooms > 1;
  const { x, y } = getUnitPosition(unit);
  const night = timeOfDay === "night";
  const light = TIME_CONFIG[timeOfDay].interiorLight;

  useFrame((_, delta) => {
    scale.current += (1 - scale.current) * (1 - Math.exp(-delta * 5));
    apartment.current?.scale.set(
      scale.current * home.interiorScale[0],
      scale.current,
      scale.current * home.interiorScale[1],
    );
  });

  return (
    <group
      ref={apartment}
      position={[x, y, 0]}
      scale={[0.34 * home.interiorScale[0], 0.34, 0.34 * home.interiorScale[1]]}
    >
      {/* shell */}
      <Block position={[0, -0.08, 0]} size={[7.6, 0.2, 5.6]} color="#c5beb2" />
      <Block position={[0, 1.42, -2.72]} size={[7.6, 2.9, 0.16]} color="#aaa497" />
      <Block position={[-3.72, 1.42, 0]} size={[0.16, 2.9, 5.6]} color="#aaa497" />
      <Block position={[3.72, 1.42, -1.32]} size={[0.16, 2.9, 2.8]} color="#aaa497" />
      <Block position={[3.72, 1.42, 2.02]} size={[0.16, 2.9, 1.35]} color="#aaa497" />
      <Block position={[0.35, 1.42, -0.95]} size={[0.13, 2.9, 2.9]} color="#c3bcae" />
      <Block position={[2.05, 0.72, 1.38]} size={[3.2, 0.12, 0.12]} color="#c3bcae" />

      <LivingRoom night={night} light={light} secondBedroom={hasSecondBedroom} />
      <Kitchen night={night} light={light} />
      <Bedroom night={night} light={light} />
      {hasSecondBedroom && <SecondBedroom night={night} light={light} />}
      <Terrace />

      <RoomLabel position={[-2, 2.9, -1]}>LIVING</RoomLabel>
      <RoomLabel position={[2.25, 2.9, -1.7]}>KITCHEN</RoomLabel>
      <RoomLabel position={[2.3, 2.9, 0.7]}>BEDROOM</RoomLabel>
      {hasSecondBedroom && <RoomLabel position={[-2.35, 2.9, -1.45]}>BEDROOM 02</RoomLabel>}
      <RoomLabel position={[-1.2, 2.9, 2.1]}>BALCONY</RoomLabel>
    </group>
  );
}

function ApartmentModel() {
  const { scene } = useGLTF("/models/apartment.glb");
  return <primitive object={scene} />;
}

/* ------------------------------------------------------------------ */
/* Camera + scene                                                      */
/* ------------------------------------------------------------------ */

function CameraRig({
  resetKey,
  viewRotation,
  sceneView,
  selectedUnit,
  transitionUnit,
  apartmentModelAvailable,
  controls,
  onTransitionComplete,
}: {
  resetKey: number;
  viewRotation: number;
  sceneView: SceneView;
  selectedUnit: SelectedUnit | null;
  transitionUnit: SelectedUnit | null;
  apartmentModelAvailable: boolean;
  controls: React.RefObject<OrbitControlsImpl | null>;
  onTransitionComplete: (view: SceneView) => void;
}) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const defaultPosition = useRef(new Vector3(20, 19, 29));
  const defaultTarget = useRef(new Vector3(0, 6.4, 0));
  const goalPosition = useRef(new Vector3());
  const goalTarget = useRef(new Vector3());
  const rotating = useRef(true);

  useEffect(() => {
    const activeUnit = selectedUnit ?? transitionUnit;
    if (sceneView !== "building" && !activeUnit) return;
    if (sceneView === "building" && selectedUnit) return;

    let target: Vector3;
    let position: Vector3;
    if (sceneView === "approach" || sceneView === "returning") {
      const { x: unitX, y: unitY } = getUnitPosition(activeUnit!);
      const penthouse = activeUnit!.kind === "penthouse";
      const penthouseFrontZ = penthouse
        ? 3.4 * getConceptHome(activeUnit!).interiorScale[1] / 2 + 0.08
        : FRONT_Z + 0.06;
      target = new Vector3(unitX, unitY + (penthouse ? 1.15 : 0.65), penthouseFrontZ);
      const currentTarget = controls.current?.target ?? defaultTarget.current;
      const direction = camera.position.clone().sub(currentTarget).normalize();
      if (direction.lengthSq() === 0) direction.set(0.52, 0.28, 0.8).normalize();
      position = target.clone().add(direction.multiplyScalar(6.2));
    } else if (sceneView === "apartment") {
      const unitPosition = getUnitPosition(activeUnit!);
      const unitX = apartmentModelAvailable ? 0 : unitPosition.x;
      const unitY = apartmentModelAvailable ? 0 : unitPosition.y;
      target = new Vector3(unitX, unitY + 1.25, 0);
      if (apartmentModelAvailable) {
        position = target.clone().add(new Vector3(0.7, 6.75, 9.2));
      } else {
        const aspect = Math.max(size.width / Math.max(size.height, 1), 0.4);
        const viewWidth = activeUnit!.kind === "penthouse"
          ? PENTHOUSE_VIEW_WIDTH
          : APARTMENT_VIEW_WIDTH * Math.max(...getConceptHome(activeUnit!).interiorScale);
        const distance =
          viewWidth /
          (2 * Math.tan((CAMERA_FOV * Math.PI) / 360) * aspect);
        const viewDirection = new Vector3(0.04, 0.62, 0.78).normalize();
        position = target.clone().add(viewDirection.multiplyScalar(distance));
      }
    } else {
      target = defaultTarget.current.clone();
      position = defaultPosition.current.clone();
    }

    const offset = position.sub(target).applyAxisAngle(
      new Vector3(0, 1, 0),
      (viewRotation * Math.PI) / 4,
    );
    goalTarget.current.copy(target);
    goalPosition.current.copy(target).add(offset);
    rotating.current = true;
    if (controls.current) controls.current.enabled = false;
  }, [
    apartmentModelAvailable,
    camera,
    controls,
    resetKey,
    sceneView,
    size.height,
    size.width,
    selectedUnit,
    transitionUnit,
    viewRotation,
  ]);

  useFrame(({ camera }, delta) => {
    if (!rotating.current) return;

    const easing = 1 - Math.exp(-delta * 5.5);
    camera.position.lerp(goalPosition.current, easing);
    if (controls.current) {
      controls.current.target.lerp(goalTarget.current, easing);
      camera.lookAt(controls.current.target);
      controls.current.update();

      const positionIsClose = camera.position.distanceToSquared(goalPosition.current) < 0.0036;
      const targetIsClose = controls.current.target.distanceToSquared(goalTarget.current) < 0.0036;
      if (positionIsClose && targetIsClose) {
        camera.position.copy(goalPosition.current);
        controls.current.target.copy(goalTarget.current);
        controls.current.update();
        controls.current.enabled = true;
        rotating.current = false;
        if (sceneView === "approach" || sceneView === "returning") {
          onTransitionComplete(sceneView);
        }
      }
    }
  });

  return null;
}

function SunMarker({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[1.15, 24, 24]} />
        <meshBasicMaterial color="#fff1bc" toneMapped={false} fog={false} />
      </mesh>
      <mesh scale={1.7}>
        <sphereGeometry args={[1.15, 24, 24]} />
        <meshBasicMaterial
          color="#f8c56d"
          transparent
          opacity={0.2}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </mesh>
    </group>
  );
}

function SunDirectionUpdater({
  position,
  onDirectionChange,
}: {
  position: Vec3;
  onDirectionChange: (angle: number) => void;
}) {
  const { camera } = useThree();
  const sunDirection = useMemo(
    () => new Vector3(position[0], 0, position[2]).normalize(),
    [position],
  );
  const cameraForward = useMemo(() => new Vector3(), []);
  const cameraRight = useMemo(() => new Vector3(), []);
  const worldUp = useMemo(() => new Vector3(0, 1, 0), []);
  const previousAngle = useRef(Number.NaN);

  useFrame(() => {
    camera.getWorldDirection(cameraForward);
    cameraForward.y = 0;
    cameraForward.normalize();
    cameraRight.crossVectors(cameraForward, worldUp).normalize();
    const angle = Math.atan2(
      sunDirection.dot(cameraRight),
      sunDirection.dot(cameraForward),
    );
    if (!Number.isFinite(previousAngle.current) || Math.abs(angle - previousAngle.current) > 0.01) {
      previousAngle.current = angle;
      onDirectionChange(angle);
    }
  });

  return null;
}

function SceneContents({
  resetKey,
  viewRotation,
  apartmentModelAvailable,
  selectedUnit,
  onSelectUnit,
  onSunDirectionChange,
  onUserInteraction,
  timeOfDay,
  sunHour,
  autoRotate,
}: {
  resetKey: number;
  viewRotation: number;
  apartmentModelAvailable: boolean;
  selectedUnit: SelectedUnit | null;
  onSelectUnit: (unit: SelectedUnit) => void;
  onSunDirectionChange: (angle: number) => void;
  onUserInteraction: () => void;
  timeOfDay: TimeOfDay;
  sunHour: number;
  autoRotate: boolean;
}) {
  const controls = useRef<OrbitControlsImpl>(null);
  const previousUnit = useRef<SelectedUnit | null>(null);
  const [sceneView, setSceneView] = useState<SceneView>("building");
  const [transitionUnit, setTransitionUnit] = useState<SelectedUnit | null>(null);
  const config = TIME_CONFIG[timeOfDay];
  const night = timeOfDay === "night";
  const sun = getIllustrativeSun(sunHour);

  useEffect(() => {
    if (selectedUnit) {
      setTransitionUnit(selectedUnit);
      setSceneView(previousUnit.current
        ? "apartment"
        : apartmentModelAvailable
          ? "apartment"
          : "approach");
    } else if (previousUnit.current) {
      setTransitionUnit(previousUnit.current);
      setSceneView("returning");
    }
    previousUnit.current = selectedUnit;
  }, [apartmentModelAvailable, selectedUnit]);

  const handleTransitionComplete = useCallback((view: SceneView) => {
    if (view === "approach") {
      setSceneView("apartment");
    } else if (view === "returning") {
      setSceneView("building");
      setTransitionUnit(null);
    }
  }, []);
  const activeUnit = selectedUnit ?? transitionUnit;
  const showApartment = sceneView === "apartment" || sceneView === "returning";

  return (
    <>
      {showApartment ? (
        <color attach="background" args={[config.interiorBg]} />
      ) : (
        <>
          {night ? (
            <>
              <color attach="background" args={[config.bg]} />
              <Stars radius={90} depth={30} count={2500} factor={3} fade speed={0.4} />
              <mesh position={[-35, 32, -45]}>
                <sphereGeometry args={[2.2, 24, 24]} />
                <meshBasicMaterial color="#f4efdc" fog={false} />
              </mesh>
            </>
          ) : (
            <>
              <Sky
                sunPosition={sun.position}
                turbidity={timeOfDay === "dusk" ? 10 : 6}
                rayleigh={timeOfDay === "dusk" ? 3 : 1.2}
              />
              {sceneView === "building" && (
                <>
                  <SunMarker position={sun.position} />
                  <SunDirectionUpdater
                    position={sun.position}
                    onDirectionChange={onSunDirectionChange}
                  />
                </>
              )}
            </>
          )}
          <fog attach="fog" args={[config.fog, 45, 110]} />
        </>
      )}

      <ambientLight intensity={config.ambient} color={config.ambientColor} />
      <directionalLight
        position={night ? [-8, 14, 6] : sun.position}
        intensity={night ? config.sun : config.sun * sun.intensity}
        color={config.sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0004}
      />
      <Suspense fallback={null}>
        {showApartment ? (
          apartmentModelAvailable ? (
            <ApartmentModel />
          ) : (
            activeUnit && (
              <SelectedApartment
                key={`${activeUnit.kind}-${activeUnit.floor}-${activeUnit.apartment}`}
                unit={activeUnit}
                timeOfDay={timeOfDay}
              />
            )
          )
        ) : (
          <>
            <Building onSelectUnit={onSelectUnit} selectedUnit={selectedUnit} night={night} />
            <Environs night={night} grass={config.grass} />
            <ContactShadows
              position={[0, -0.36, 0]}
              opacity={night ? 0.25 : 0.4}
              scale={32}
              blur={2.6}
              far={9}
            />
          </>
        )}
        <Environment preset={config.env} />
      </Suspense>
      <OrbitControls
        ref={controls}
        makeDefault
        onStart={onUserInteraction}
        enableDamping
        dampingFactor={0.07}
        enablePan={false}
        enableRotate
        enableZoom
        rotateSpeed={0.65}
        zoomSpeed={0.8}
        minDistance={4}
        maxDistance={56}
        minPolarAngle={0.12}
        maxPolarAngle={Math.PI * 0.49}
        autoRotate={autoRotate && sceneView === "building"}
        autoRotateSpeed={0.5}
      />
      <CameraRig
        resetKey={resetKey}
        viewRotation={viewRotation}
        sceneView={sceneView}
        selectedUnit={selectedUnit}
        transitionUnit={transitionUnit}
        apartmentModelAvailable={apartmentModelAvailable}
        controls={controls}
        onTransitionComplete={handleTransitionComplete}
      />
    </>
  );
}

export default function ApartmentScene({
  resetKey,
  viewRotation,
  apartmentModelAvailable,
  selectedUnit,
  onSelectUnit,
  onSunDirectionChange,
  onUserInteraction,
  timeOfDay = "day",
  sunHour = 9,
  autoRotate = false,
}: {
  resetKey: number;
  viewRotation: number;
  apartmentModelAvailable: boolean;
  selectedUnit: SelectedUnit | null;
  onSelectUnit: (unit: SelectedUnit) => void;
  onSunDirectionChange: (angle: number) => void;
  onUserInteraction: () => void;
  timeOfDay?: TimeOfDay;
  sunHour?: number;
  autoRotate?: boolean;
}) {
  return (
    <Canvas
      camera={{ position: [17, 15, 23], fov: CAMERA_FOV }}
      shadows
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: "low-power" }}
    >
      <SceneContents
        resetKey={resetKey}
        viewRotation={viewRotation}
        apartmentModelAvailable={apartmentModelAvailable}
        selectedUnit={selectedUnit}
        onSelectUnit={onSelectUnit}
        onSunDirectionChange={onSunDirectionChange}
        onUserInteraction={onUserInteraction}
        timeOfDay={timeOfDay}
        sunHour={sunHour}
        autoRotate={autoRotate}
      />
    </Canvas>
  );
}
