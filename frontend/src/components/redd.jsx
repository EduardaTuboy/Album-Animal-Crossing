import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

import { animationFrames } from "../reddAssets";

import card from "../assets/unlocked.png";
import redd from "../assets/Redd.png";
import dialog1 from "../assets/Redd-dialogue-1.png";
import dialog2 from "../assets/Redd-dialogue-2.png";
import "../styles/redd.css";
import { useUserProfile, useClaimCard } from "../api/usersQueries.js";

function Redd({ email }) {
  const [dialogStep, setDialogStep] = useState(0);

  const [showOpeningAnimation, setShowOpeningAnimation] = useState(false);
  const [isApiProcessing, setIsApiProcessing] = useState(false);
  
  const [currentAnimationFrame, setCurrentAnimationFrame] = useState(0);

  const { data: userProfile, isLoading: isProfileLoading } = useUserProfile(email);
  const availableCards = userProfile?.acumulated_cards || 0;
  const claimCardMutation = useClaimCard();

  useEffect(() => {
    let interval;
    if (showOpeningAnimation) {
      let frame = 0;
      setCurrentAnimationFrame(0);
      
      interval = setInterval(() => {
        frame++;
        if (frame < animationFrames.length) {
          setCurrentAnimationFrame(frame);
        } else {
          clearInterval(interval);
          setShowOpeningAnimation(false);
        }
      }, 150); // ms per frame
    }    
    // Security cleanup in case the component unmounts
    return () => clearInterval(interval); 
  }, [showOpeningAnimation]);

  const handleClaimCard = async () => {
    if (availableCards > 0 && !claimCardMutation.isPending && !showOpeningAnimation && !isApiProcessing) {
      setShowOpeningAnimation(true);
      runApiClaims();
    }
  };

  const runApiClaims = async () => {
    setIsApiProcessing(true);
    const newStickers = [];

    try {
      for (let i = 0; i < availableCards; i++) {
        const data = await claimCardMutation.mutateAsync(email);
        newStickers.push(`Sticker ${data.sticker.number} (${data.rarityDrawn})`);
      }
      
      // console.log(
      //   `Parabéns! Você resgatou ${availableCards} cartas e ganhou:\n\n${newStickers.join('\n')}`
      // );

    } catch (error) {
      alert(error.message || "Houve um erro ao resgatar algumas de suas cartas.");
    } finally {
      setIsApiProcessing(false);
      setDialogStep(0);
    }
  };

  const isInteractionDisabled = 
    claimCardMutation.isPending || 
    isProfileLoading || 
    showOpeningAnimation || 
    isApiProcessing;

  return (
    <div className="redd-container">
      <AnimatePresence>
        {showOpeningAnimation && (
          <motion.div 
            className="animation-overlay"
            initial={{ opacity: 0 }}    
            animate={{ opacity: 1 }}    
            exit={{ opacity: 0 }}       
            transition={{ duration: 0.3 }}
          >
            <img 
              src={animationFrames[currentAnimationFrame]}
              alt="Opening present" 
              className="animation-frame" 
            />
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