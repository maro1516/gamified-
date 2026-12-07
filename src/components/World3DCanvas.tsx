import React, { useEffect, useRef } from 'react';
import type { MoroccanRealm, PhotoStepWaypoint } from '../game/destinations';
import type { GenieTrainedKey } from '../game/explorerLogic';
import type { TimeOfDayId } from '../game/weatherLogic';
import {
  mountPhotosphereWorld,
  type PhotosphereController,
} from '../engine/photosphereWorld3D';

export interface World3DCanvasProps {
  realm: MoroccanRealm;
  timeOfDay: TimeOfDayId;
  activeKeys: Set<GenieTrainedKey>;
  referenceImageUrl: string | null;
  discoverySignal: { slotIndex: 0 | 1 | 2; nonce: number } | null;
  steerSignal: { prompt: string; nonce: number } | null;
  jumpToStepSignal?: { stepIndex: number; nonce: number } | null;
  onStepDistance?: (deltaSteps: number) => void;
  onWaypointChange?: (stepIndex: number, waypoint: PhotoStepWaypoint) => void;
}

export const World3DCanvas: React.FC<World3DCanvasProps> = ({
  realm,
  timeOfDay,
  activeKeys,
  referenceImageUrl,
  discoverySignal,
  steerSignal,
  jumpToStepSignal,
  onStepDistance,
  onWaypointChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<PhotosphereController | null>(null);
  const onStepDistanceRef = useRef(onStepDistance);
  const onWaypointChangeRef = useRef(onWaypointChange);
  onStepDistanceRef.current = onStepDistance;
  onWaypointChangeRef.current = onWaypointChange;

  // Mount interactive real-photo WebGL depth-parallax photosphere once per realm/image seed
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ctrl = mountPhotosphereWorld(el, realm, timeOfDay, referenceImageUrl, {
      onStepDistance: (delta) => onStepDistanceRef.current?.(delta),
      onWaypointChange: (idx, wp) => onWaypointChangeRef.current?.(idx, wp),
    });
    controllerRef.current = ctrl;

    return () => {
      controllerRef.current = null;
      ctrl.dispose();
    };
  }, [realm.id, realm.category, referenceImageUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync live active movement keys into Three.js loop
  useEffect(() => {
    controllerRef.current?.setActiveKeys(activeKeys);
  }, [activeKeys]);

  // Sync Time of Day atmosphere lighting dynamically
  useEffect(() => {
    controllerRef.current?.setTimeOfDay(timeOfDay);
  }, [timeOfDay]);

  // Trigger landmark discovery viewpoint warp
  useEffect(() => {
    if (discoverySignal) {
      controllerRef.current?.triggerDiscovery(discoverySignal.slotIndex);
    }
  }, [discoverySignal]);

  // Trigger custom atmosphere/scene steering
  useEffect(() => {
    if (steerSignal) {
      controllerRef.current?.steerScene(steerSignal.prompt);
    }
  }, [steerSignal]);

  // Jump directly to a clicked spatial waypoint or viewpoint dot
  useEffect(() => {
    if (jumpToStepSignal) {
      controllerRef.current?.goToStep(jumpToStepSignal.stepIndex);
    }
  }, [jumpToStepSignal]);

  return (
    <div
      ref={containerRef}
      data-testid="local-3d-world-canvas"
      className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
    />
  );
};
