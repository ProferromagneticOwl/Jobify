// Face Detection Module using BlazeFace

class FaceDetector {
    constructor() {
        this.model = null;
        this.isDetecting = false;
        this.eyeContactData = {
            totalFrames: 0,
            eyeContactFrames: 0,
            percentage: 0
        };
        // Track consecutive frames without eye contact for gradual decrease
        this.consecutiveNoEyeContact = 0;
        this.decreaseRate = 0.5; // Percentage points to decrease per frame without eye contact
    }

    async initialize() {
        try {
            // Load BlazeFace - simpler and more reliable than MediaPipe
            this.model = await blazeface.load();
            console.log('✅ BlazeFace model loaded successfully');
            return true;
        } catch (error) {
            console.error('❌ Error loading BlazeFace model:', error);
            return false;
        }
    }

    async detectFace(video, canvas) {
        if (!this.model || !this.isDetecting) {
            return null;
        }

        try {
            // Check if video is ready
            if (video.readyState < 2) {
                return null;
            }
            
            const predictions = await this.model.estimateFaces(video, false);
            
            if (predictions && predictions.length > 0) {
                const face = predictions[0];
                this.drawFaceBox(canvas, face);
                
                // Analyze if actually looking at camera based on face position
                const eyeContact = this.analyzeEyeContact(face, canvas);
                this.updateEyeContactData(eyeContact);
                
                // Log first detection
                if (this.eyeContactData.totalFrames === 1) {
                    console.log('✅ First face detected with BlazeFace! Eye contact tracking started.');
                }
                
                // Log every 50 frames
                if (this.eyeContactData.totalFrames % 50 === 0) {
                    console.log('👁️ Face detected, percentage:', this.eyeContactData.percentage.toFixed(1) + '%');
                }
                
                return {
                    detected: true,
                    eyeContact: eyeContact,
                    eyeContactPercentage: this.eyeContactData.percentage
                };
            } else {
                // No face detected - treat as no eye contact
                this.updateEyeContactData(false);
                
                if (this.eyeContactData.totalFrames % 50 === 0) {
                    console.log('⚠️ No face detected in frame');
                }
            }
            
            return { 
                detected: false, 
                eyeContact: false, 
                eyeContactPercentage: this.eyeContactData.percentage 
            };
        } catch (error) {
            console.error('❌ Error detecting face:', error);
            return null;
        }
    }

    updateEyeContactData(hasEyeContact) {
        this.eyeContactData.totalFrames++;
        
        if (hasEyeContact) {
            this.eyeContactData.eyeContactFrames++;
            // Reset consecutive no eye contact counter
            this.consecutiveNoEyeContact = 0;
            
            // Calculate percentage normally
            this.eyeContactData.percentage = 
                (this.eyeContactData.eyeContactFrames / this.eyeContactData.totalFrames) * 100;
        } else {
            // Increment consecutive frames without eye contact
            this.consecutiveNoEyeContact++;
            
            // Gradually decrease percentage when not looking
            // Start decreasing after 5 consecutive frames without eye contact
            if (this.consecutiveNoEyeContact > 5) {
                this.eyeContactData.percentage = Math.max(
                    0, 
                    this.eyeContactData.percentage - this.decreaseRate
                );
            }
        }
    }

    drawFaceBox(canvas, face) {
        const ctx = canvas.getContext('2d');
        
        // Clear previous drawings
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Get face bounding box
        const start = face.topLeft;
        const end = face.bottomRight;
        const size = [end[0] - start[0], end[1] - start[1]];
        
        // Draw face box
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.8)';
        ctx.lineWidth = 3;
        ctx.strokeRect(start[0], start[1], size[0], size[1]);
        
        // Draw landmarks (eyes, nose, mouth, ears)
        if (face.landmarks) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.8)';
            face.landmarks.forEach(landmark => {
                ctx.beginPath();
                ctx.arc(landmark[0], landmark[1], 4, 0, 2 * Math.PI);
                ctx.fill();
            });
        }
        
        // Draw "FACE DETECTED" label
        ctx.fillStyle = 'rgba(16, 185, 129, 0.9)';
        ctx.font = 'bold 18px Arial';
        ctx.fillText('✓ FACE DETECTED', start[0], start[1] - 10);
    }

    startDetection() {
        this.isDetecting = true;
        console.log('🎬 Face detection started');
    }

    stopDetection() {
        this.isDetecting = false;
        console.log('⏹️ Face detection stopped');
    }

    resetData() {
        this.eyeContactData = {
            totalFrames: 0,
            eyeContactFrames: 0,
            percentage: 0
        };
        this.consecutiveNoEyeContact = 0;
    }

    getEyeContactPercentage() {
        return Math.round(this.eyeContactData.percentage);
    }

    analyzeEyeContact(face, canvas) {
        // Check if face is centered in frame (indicates looking at camera)
        const start = face.topLeft;
        const end = face.bottomRight;
        
        // Calculate face center
        const faceCenterX = (start[0] + end[0]) / 2;
        const faceCenterY = (start[1] + end[1]) / 2;
        
        // Calculate frame center
        const frameCenterX = canvas.width / 2;
        const frameCenterY = canvas.height / 2;
        
        // Calculate deviation from center
        const horizontalDeviation = Math.abs(faceCenterX - frameCenterX);
        const verticalDeviation = Math.abs(faceCenterY - frameCenterY);
        
        // Normalize by frame size
        const horizontalRatio = horizontalDeviation / canvas.width;
        const verticalRatio = verticalDeviation / canvas.height;
        
        // Face should be relatively centered (within 25% of frame center)
        const isCentered = horizontalRatio < 0.25 && verticalRatio < 0.25;
        
        // Check face size (if too small, person might be far/turned away)
        const faceWidth = end[0] - start[0];
        const faceHeight = end[1] - start[1];
        const faceArea = faceWidth * faceHeight;
        const frameArea = canvas.width * canvas.height;
        const faceRatio = faceArea / frameArea;
        
        // Face should occupy at least 5% of frame
        const isCloseEnough = faceRatio > 0.05;
        
        // Good eye contact if face is centered and close enough
        const hasEyeContact = isCentered && isCloseEnough;
        
        // Log occasionally
        if (this.eyeContactData.totalFrames % 50 === 0) {
            console.log('👁️ Eye contact check:', {
                centered: isCentered,
                closeEnough: isCloseEnough,
                eyeContact: hasEyeContact,
                horizontalRatio: horizontalRatio.toFixed(3),
                verticalRatio: verticalRatio.toFixed(3),
                faceRatio: faceRatio.toFixed(3)
            });
        }
        
        return hasEyeContact;
    }

    getEyeContactScore() {
        const percentage = this.eyeContactData.percentage;
        
        if (percentage >= 70) return 'Excellent';
        if (percentage >= 50) return 'Good';
        if (percentage >= 30) return 'Fair';
        return 'Needs Improvement';
    }
}
