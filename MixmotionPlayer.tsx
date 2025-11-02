import cn from "classnames";
import React, { useEffect, useCallback, useState } from "react";
import { init } from "@noriginmedia/norigin-spatial-navigation";
import { use100vh } from "react-div-100vh";
import { MixmotionPlayerUI } from "./MixmotionPlayerUI";
import { MixmotionPlayerProps } from "./types";
import type { ButtonProps } from "./types";
import { useStore } from "./hooks";

import "./mixmotion-player.scss";

export const MixmotionPlayer: React.FC<MixmotionPlayerProps & { audioRef: React.RefObject<HTMLAudioElement> }> = (props) => {  
  const { audioRef } = props;
  const [audioSrc, setAudioSrc] = useState<string>("");

  useEffect(() => {
  console.log("audioSrc changed:", audioSrc);
}, [audioSrc]);

const customButtons: ButtonProps[] = [
  {
    action: "playpause",
    align: "center",
    onPress: () => {
  const audio = audioRef.current;
  if (!audio) return;

  if (audio.paused) {
    audio.play().then(() => {
      console.log("Playback started successfully on iOS");
    }).catch((err) => {
      console.warn("iOS blocked playback:", err);
    });
  } else {
    audio.pause();
  }
}
,
  },
  {
    action: "collapse",
    align: "right",
  },
];
  
  const {
    url,
    width,
    height,
    style,
    children,
    onReady,
    onPlay,
    onPause,
    onBuffering,
    onEnded,
    onError,
  } = props;

  init({
    debug: false,
    visualDebug: false,
    throttle: 100,

  });

  const actions = useStore((s) => s.actions);
  const loaded = useStore((s) => s.loaded);
  const shows = useStore((s) => s.shows) || [];
  const showIndex = useStore((s) => s.showIndex) || 0;
  const showUnavailable = useStore((s) => s.showUnavailable);

  const div100vh = use100vh();

  const incrementShowIndex = useCallback(() => {
    showIndex !== null &&
      showIndex < shows.length - 1 &&
      actions.setShowIndex(showIndex + 1);
  }, [showIndex, shows]);

console.log("shows:", shows);
console.log("showIndex:", showIndex);


useEffect(() => {
  setAudioSrc(url || ""); 
}, [url]);

  useEffect(() => {
    actions.setCollapsed(props.collapsed);
  }, [props.collapsed]);

  return (
    <div
      className="mixmotion-player"
      data-testid="mixmotion-player"
      style={{
        width: width || "100%",
        height: height || div100vh || "100%",
        ...style,
      }}
    >
        <>
          <audio
  ref={audioRef}
  src={audioSrc}
    onLoadedMetadata={() => {
    const duration = audioRef.current?.duration ?? 0;
    actions.setDuration(duration);
  }}
  onTimeUpdate={() => {
    {
    const currentTime = audioRef.current?.currentTime ?? 0;
    actions.setProgress(currentTime);
    }
  }}
  onCanPlay={() => {
    actions.setLoaded(true);
    actions.setShowUnavailable(false);
    console.log("onCanPlay fired!!");
    onReady?.(audioRef.current);
  }}
  onPlay={() => {
    actions.setPlaying(true);
    onPlay?.();
  }}
  onPause={() => {
    actions.setPlaying(false);
    onPause?.();
  }}
  onEnded={() => {
    incrementShowIndex();
    onEnded?.();
  }}
  onWaiting={() => {
    actions.setLoaded(false);
    onBuffering?.();
  }}
  onError={(e) => {
    actions.setShowUnavailable(true);
    onError?.(e);
    console.log("showUnavailable state:", showUnavailable)
  }}
  />
          {<MixmotionPlayerUI {...props} customButtons={customButtons} audioRef={audioRef} />}

          {children}
        </>
      
      {!loaded && !showUnavailable && <MixmotionSpinner />}
    </div>
  );
};

const MixmotionSpinner: React.FC = () => {
  return (
    <svg className={cn("mixmotion-player__spinner")} viewBox="0 0 24 24">
      <path
        d="M12,1A11,11,0,1,0,23,12,11,11,0,0,0,12,1Zm0,19a8,8,0,1,1,8-8A8,8,0,0,1,12,20Z"
        opacity=".25"
      />
      <path
        d="M12,4a8,8,0,0,1,7.89,6.7A1.53,1.53,0,0,0,21.38,12h0a1.5,1.5,0,0,0,1.48-1.75,11,11,0,0,0-21.72,0A1.5,1.5,0,0,0,2.62,12h0a1.53,1.53,0,0,0,1.49-1.3A8,8,0,0,1,12,4Z"
        className="path"
      />
    </svg>
  );
};