import cn from "classnames";
import React, { useRef, useCallback, useEffect } from "react";
import { useStore } from "../hooks";
import ControlButton from "./PlayerButton";
import { formatTime } from "./../utils";

import "./progress-bar.scss";

/*type ProgressBarProps = {
  audioRef: React.RefObject<HTMLAudioElement>;
};*/

function ProgressBar({ audioRef }: { audioRef: React.RefObject<HTMLAudioElement> }) {
  const barRef = useRef<HTMLDivElement>(null);
  const isPressed = useRef<boolean>(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const actions = useStore((s) => s.actions);
  const duration = useStore((s) => s.duration) || 0;
  const progress = useStore((s) => s.progress);
  //const player = useStore((s) => s.player);
  const playing = useStore((s) => s.playing);

  const currentTime = progress || 0;
  const progressPercentage = (currentTime / duration) * 100;
  const skipIncrement = duration / 20;
  //const wasPlayingRef = useRef<Boolean>(false);
  const newPositionRef = useRef<number>(0);

  const scrubbing = useStore((s) => s.scrubbing);
  const setScrubbing = useStore((s) => s.setScrubbing);

  const handleSkip = useCallback(
    (dir: number) => {
      let updatedTime = currentTime + skipIncrement * dir;
      if (dir === 1 && updatedTime >= duration) updatedTime = duration;
      else if (dir === -1 && updatedTime <= 0) updatedTime = 0;
      actions.setProgress(updatedTime);
      if (audioRef.current) audioRef.current.currentTime = updatedTime;;
    },
    [/*player,*/ skipIncrement, currentTime, duration]
  );

const handleMoveToPosition = useCallback(
  (event: React.MouseEvent | React.TouchEvent) => {
    const innerDiv = barRef.current;
    if (!innerDiv || !audioRef.current) return;

    const isTouch = "touches" in event;
    const clickX = isTouch
      ? (event as React.TouchEvent).touches[0].clientX - innerDiv.getBoundingClientRect().left
      : (event as React.MouseEvent).nativeEvent.offsetX;

    const calculatedPercentage = clickX / innerDiv.offsetWidth;
    const clampedPercentage = Math.max(0, Math.min(1, calculatedPercentage));
    const calculatedTime = clampedPercentage * duration;
    const seekTime = Math.min(duration, Math.max(0, calculatedPercentage * duration));

    // Save the new time directly to the ref
    newPositionRef.current = calculatedTime;
    console.log("Seeking to:", calculatedPercentage * duration);


    // Update store for UI to reflect
    actions.setProgress(calculatedTime);
    audioRef.current.currentTime = seekTime
  },
  [barRef, duration, audioRef]
);


  const handleMove = useCallback(
    (event: React.MouseEvent | React.TouchEvent) => {
      if (!scrubbing) return;
      event.preventDefault();
      handleMoveToPosition(event);
    },
    [scrubbing, handleMoveToPosition]
  );

  const handleStart = useCallback((event: React.MouseEvent | React.TouchEvent) => {
  setScrubbing?.(true);
  handleMoveToPosition(event);
}, [setScrubbing, handleMove]);

const handleEnd = useCallback(
  (event: React.MouseEvent | React.TouchEvent) => {
    if (!scrubbing) return;
    setScrubbing?.(false);
    event.preventDefault();

    if (audioRef.current) {
      audioRef.current.currentTime = newPositionRef.current;
      audioRef.current.play();
    }
  },
  [scrubbing, audioRef]
);


  /*
  const handleStart = useCallback(
    (event: React.MouseEvent | React.TouchEvent) => {
      isPressed.current = true;
      wasPlayingRef.current = false;
      handleMove(event);
    },
    [isPressed, handleMove]
  );

const handleEnd = useCallback(
  (event: React.MouseEvent | React.TouchEvent) => {
    if (!isPressed.current) return;
    isPressed.current = false;
    event.preventDefault();

    if (audioRef.current) {
      audioRef.current.currentTime = currentTime;
      if (wasPlayingRef.current) {
        audioRef.current.play();
      }
    }
  },
  [currentTime, audioRef]
);

  const updateProgress = useCallback(async () => {
    if (player) {
       {
        const seconds = audioRef.current?.currentTime;
        actions.setProgress(seconds ?? currentTime + 1);
      } 
    }
  }, [player, actions, currentTime]);
*/

const updateProgress = useCallback(() => {
  if (audioRef?.current && !scrubbing) {
    try {
      const currentTime = audioRef.current.currentTime;
      actions.setProgress(currentTime);
    } catch (e) {
      console.error("Could not get current time", e);
    }
  }
}, [scrubbing, audioRef, currentTime]);

  useEffect(() => {
    if (playing && !isPressed.current) {
      timerRef.current = setInterval(updateProgress, 1000);
    } else {
      clearInterval(timerRef.current!);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [updateProgress, playing, isPressed]);

  return (
    <div className={cn("progress-bar")} data-testid="progress-bar">
      <span data-testid="current-time" className="time">
        {formatTime(currentTime)}
      </span>
      <span
        className="bar-wrapper"
        onMouseDown={handleStart}
        onTouchStart={handleStart}
        onMouseMove={handleMove}
        onTouchMove={handleMove}
        onMouseUp={handleEnd}
        onMouseLeave={handleEnd}
        onTouchEnd={handleEnd}
      >
        <div className="bar" ref={barRef}>
          <ControlButton
            style={{ left: `${progressPercentage}%` }}
            className="progress-bar-button"
            focusKey="progress-bar-button"
            key="progress-bar-button"
            handleArrowPress={(dir: string) => {
              if (dir === "up" || dir === "down") return true;
              dir === "left" ? handleSkip(-1) : handleSkip(1);
              return false;
            }}
          />

          <span
            className="fill"
            style={{ width: `${progressPercentage}%` }}
          ></span>
        </div>
      </span>

      <span data-testid="duration" className="time time--duration">
        {formatTime(duration)}
      </span>
    </div>
  );
}

export default ProgressBar;
