import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

import { animationFrames } from "../reddAssets";
import card from "../assets/unlocked.png";
import redd from "../assets/Redd.png";
import dialog1 from "../assets/Redd-dialogue-1.png";
import dialog2 from "../assets/Redd-dialogue-2.png";
import "../styles/redd.css";

import { useUserProfile, useClaimCard } from "../api/usersQueries.js";
import { useAlbum } from "../api/stickersQueries.js";
import Sticker from "../components/sticker";

const ANIMATION_INTERVAL_MS = 150;

function Redd({ email }) {
  const [dialogStep, setDialogStep] = useState(0);

  const [showOverlay, setShowOverlay] = useState(false);
  const [isAnimatingPackage, setIsAnimatingPackage] = useState(false);
  const [currentAnimationFrame, setCurrentAnimationFrame] = useState(0);
  
  const [drawnStickerNumbers, setDrawnStickerNumbers] = useState([]);
  const [showStickers, setShowStickers] = useState(false);
  const [visibleStickerCount, setVisibleStickerCount] = useState(0);
  const [isApiProcessing, setIsApiProcessing] = useState(false);
  
  const { data: userProfile, isLoading: isProfileLoading } = useUserProfile(email);
  const availableCards = userProfile?.acumulated_cards || 0;
  const claimCardMutation = useClaimCard();
  
  const { data: allStickers = [] } = useAlbum(email);

  useEffect(() => {
    let interval;
    if (isAnimatingPackage) {
      let frame = 0;
      setCurrentAnimationFrame(0);
      
      interval = setInterval(() => {
        frame++;
        if (frame < animationFrames.length) {
          setCurrentAnimationFrame(frame);
        } else {
          clearInterval(interval);
          setIsAnimatingPackage(false);
        }
      }, ANIMATION_INTERVAL_MS);
    }    
    return () => clearInterval(interval); 
  }, [isAnimatingPackage]);

  useEffect(() => {
    if (showOverlay && !isAnimatingPackage && !isApiProcessing) {
      if (drawnStickerNumbers.length > 0) {
        setShowStickers(true);
      } else {
        setShowOverlay(false);
      }
    }
  }, [showOverlay, isAnimatingPackage, isApiProcessing, drawnStickerNumbers.length]);

  useEffect(() => {
    let interval;
    if (showStickers && visibleStickerCount < drawnStickerNumbers.length) {
      interval = setInterval(() => {
        setVisibleStickerCount((prev) => prev + 1);
      }, ANIMATION_INTERVAL_MS);
    }
    return () => clearInterval(interval);
  }, [showStickers, visibleStickerCount, drawnStickerNumbers.length]);

  const handleClaimCard = async () => {
    if (availableCards > 0 && !claimCardMutation.isPending && !showOverlay && !isApiProcessing) {
      setDrawnStickerNumbers([]);
      setVisibleStickerCount(0);
      setShowStickers(false);
      
      setShowOverlay(true);
      setIsAnimatingPackage(true);
      
      runApiClaims();
    }
  };

  const runApiClaims = async () => {
    setIsApiProcessing(true);
    const newNumbers = [];

    try {
      for (let i = 0; i < availableCards; i++) {
        const data = await claimCardMutation.mutateAsync(email);
        newNumbers.push(data.sticker.number); 
      }
      setDrawnStickerNumbers(newNumbers);
    } catch (error) {
      alert(error.message || "Houve um erro ao resgatar algumas de suas cartas.");
    } finally {
      setIsApiProcessing(false);
      setDialogStep(0);
    }
  };

  const handleCloseOverlay = () => {
    if (showStickers && visibleStickerCount === drawnStickerNumbers.length) {
      setShowOverlay(false);
      setShowStickers(false);
    }
  };

  const isInteractionDisabled = 
    claimCardMutation.isPending || 
    isProfileLoading || 
    showOverlay || 
    isApiProcessing;

  return (
    <div className="redd-container">
      <AnimatePresence>
        {showOverlay && (
          <motion.div 
            className="animation-overlay"
            initial={{ opacity: 0 }}    
            animate={{ opacity: 1 }}    
            exit={{ opacity: 0 }}       
            transition={{ duration: 0.3 }}
            onClick={handleCloseOverlay}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            {isAnimatingPackage && (
              <img 
                src={animationFrames[currentAnimationFrame]}
                alt="Opening present" 
                className="animation-frame" 
              />
            )}

            {showStickers && !isAnimatingPackage && (
              <div 
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "center",
                  width: "50%",
                  gap: "20px"
                }}
              >
                {drawnStickerNumbers.slice(0, visibleStickerCount).map((drawnNumber, index) => {
                  const fullStickerInfo = allStickers.find(s => s.number === drawnNumber);
                  
                  if (!fullStickerInfo) return null;

                  return (
                    <Sticker
                      key={`${drawnNumber}-${index}`} 
                      email={email}
                      number={fullStickerInfo.number}
                      name={fullStickerInfo.name}
                      gender={fullStickerInfo.gender}
                      image={fullStickerInfo.image_url}
                      description={`The ${fullStickerInfo.hobbie?.toLowerCase()} loving, ${fullStickerInfo.personality} ${fullStickerInfo.species}`}
                      // Guarantees that at least 1 is shown, since the user just received the card
                      amount={fullStickerInfo.amount > 0 ? fullStickerInfo.amount : 1} 
                      catchphrase={fullStickerInfo.catchphrase}
                      personality={fullStickerInfo.personality}
                      autograph={fullStickerInfo.autograph}
                    />
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="cards">
        {availableCards > 1 && <div className="badge">{availableCards}</div>}
        {availableCards > 0 && <img src={card} alt="Card" />}
      </div>

      <button 
        onClick={() => setDialogStep(1)} 
        disabled={isInteractionDisabled}
      >
        <img src={redd} alt="Redd" />
      </button>

      {dialogStep === 1 && (
        <img src={dialog1} alt="Dialogue 1" onClick={() => setDialogStep(2)} />
      )}

      {dialogStep === 2 && (
        <img
          src={dialog2}
          alt="Dialogue 2"
          onClick={handleClaimCard}
          style={{ cursor: isInteractionDisabled ? "not-allowed" : "pointer" }}
        />
      )}
    </div>
  );
}

export default Redd;