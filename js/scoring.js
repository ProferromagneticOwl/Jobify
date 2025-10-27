// Confidence Scoring System

class ConfidenceScorer {
    constructor() {
        this.weights = {
            eyeContact: 0.30,      // 30%
            speechClarity: 0.25,   // 25%
            pace: 0.20,            // 20%
            fillerWords: 0.15,     // 15%
            overall: 0.10          // 10% - general presence/stability
        };
    }

    calculateEyeContactScore(percentage) {
        // Convert percentage to 0-100 score
        if (percentage >= 70) return 100;
        if (percentage >= 60) return 90;
        if (percentage >= 50) return 80;
        if (percentage >= 40) return 70;
        if (percentage >= 30) return 60;
        if (percentage >= 20) return 50;
        return Math.max(percentage * 2, 0);
    }

    calculatePaceScore(wpm) {
        // Optimal range: 120-150 WPM
        if (wpm === 0) return 0;
        
        if (wpm >= 120 && wpm <= 150) {
            return 100; // Perfect pace
        } else if (wpm >= 100 && wpm < 120) {
            // Slightly slow: 80-95
            return 80 + ((wpm - 100) / 20) * 15;
        } else if (wpm > 150 && wpm <= 180) {
            // Slightly fast: 80-95
            return 95 - ((wpm - 150) / 30) * 15;
        } else if (wpm >= 80 && wpm < 100) {
            // Too slow: 60-80
            return 60 + ((wpm - 80) / 20) * 20;
        } else if (wpm > 180 && wpm <= 200) {
            // Too fast: 60-80
            return 80 - ((wpm - 180) / 20) * 20;
        } else if (wpm < 80) {
            // Very slow
            return Math.max(wpm * 0.75, 30);
        } else {
            // Very fast (>200)
            return Math.max(60 - ((wpm - 200) * 0.3), 30);
        }
    }

    calculateFillerScore(fillerPercentage) {
        // Lower is better
        if (fillerPercentage < 2) return 100;
        if (fillerPercentage < 3) return 95;
        if (fillerPercentage < 5) return 85;
        if (fillerPercentage < 7) return 75;
        if (fillerPercentage < 10) return 65;
        if (fillerPercentage < 15) return 50;
        return Math.max(50 - (fillerPercentage - 15) * 2, 20);
    }

    calculateClarityScore(analytics) {
        const { wpm, fillerPercentage, wordCount } = analytics;
        
        if (wordCount === 0) return 0;
        if (wordCount < 20) return 40; // Not enough speech
        
        // Clarity is combination of good pace and low fillers
        const paceComponent = this.calculatePaceScore(wpm);
        const fillerComponent = this.calculateFillerScore(fillerPercentage);
        
        // Weight them: 60% pace, 40% fillers for clarity
        return Math.round(paceComponent * 0.6 + fillerComponent * 0.4);
    }

    calculateOverallScore(eyeContactPercentage, speechAnalytics) {
        // If no meaningful data, return low score
        if (speechAnalytics.wordCount < 10 && eyeContactPercentage < 10) {
            return 0;
        }
        
        const eyeContactScore = this.calculateEyeContactScore(eyeContactPercentage);
        const paceScore = this.calculatePaceScore(speechAnalytics.wpm);
        const fillerScore = this.calculateFillerScore(parseFloat(speechAnalytics.fillerPercentage));
        const clarityScore = this.calculateClarityScore({
            wpm: speechAnalytics.wpm,
            fillerPercentage: parseFloat(speechAnalytics.fillerPercentage),
            wordCount: speechAnalytics.wordCount
        });
        
        // If no speech, heavily penalize
        let presenceScore = 85;
        if (speechAnalytics.wordCount === 0) {
            presenceScore = 0;
        } else if (speechAnalytics.wordCount < 20) {
            presenceScore = 40;
        }
        
        // Weighted average
        const overall = (
            eyeContactScore * this.weights.eyeContact +
            clarityScore * this.weights.speechClarity +
            paceScore * this.weights.pace +
            fillerScore * this.weights.fillerWords +
            presenceScore * this.weights.overall
        );
        
        return Math.round(overall);
    }

    getScoreGrade(score) {
        if (score >= 90) return 'A';
        if (score >= 80) return 'B';
        if (score >= 70) return 'C';
        if (score >= 60) return 'D';
        return 'F';
    }

    getScoreLabel(score) {
        if (score >= 90) return 'Excellent';
        if (score >= 80) return 'Very Good';
        if (score >= 70) return 'Good';
        if (score >= 60) return 'Fair';
        if (score >= 50) return 'Needs Improvement';
        return 'Poor';
    }

    generateFeedback(metric, score, data = {}) {
        const feedback = {
            eyeContact: {
                excellent: "Outstanding eye contact! You maintained strong visual engagement throughout the session, which conveys confidence and attentiveness.",
                good: "Good eye contact. You're making a positive impression. Try to maintain focus on the camera a bit more consistently.",
                fair: "Your eye contact could be improved. Try to look directly at the camera more often to show engagement and confidence.",
                poor: "Eye contact needs significant improvement. Remember to look at the camera as if you're looking at the interviewer. This shows confidence and interest."
            },
            pace: {
                excellent: `Perfect speaking pace at ${data.wpm} words per minute! You're speaking at an ideal rate that's easy to follow and sounds confident.`,
                good: `Good speaking pace at ${data.wpm} WPM. ${data.wpm < 120 ? 'You could speak slightly faster to sound more energetic.' : 'You could slow down just a bit for better clarity.'}`,
                fair: `Your pace of ${data.wpm} WPM ${data.wpm < 100 ? 'is too slow. Try to speak more quickly to maintain engagement.' : 'is too fast. Slow down to ensure clarity and give yourself time to think.'}`,
                poor: `Speaking pace needs work. At ${data.wpm} WPM, you're ${data.wpm < 80 ? 'speaking too slowly, which may seem uncertain.' : 'speaking too quickly, which can be hard to follow.'} Aim for 120-150 WPM.`
            },
            fillers: {
                excellent: `Excellent! You used very few filler words (${data.count} total). Your speech sounds polished and confident.`,
                good: `Good job limiting filler words to ${data.count}. With a bit more practice, you can eliminate them almost entirely.`,
                fair: `You used ${data.count} filler words. Try to pause instead of saying "um" or "like". Silence is better than fillers.`,
                poor: `You used ${data.count} filler words, which can make you seem less confident. Practice pausing instead of using fillers. It's okay to take a moment to think.`
            },
            clarity: {
                excellent: "Your speech was very clear and articulate. You communicated your thoughts effectively with good pacing and minimal fillers.",
                good: "Your speech clarity was good. You expressed yourself well, though there's room for minor improvements in pacing or reducing fillers.",
                fair: "Speech clarity could be improved. Focus on speaking at a steady pace and reducing filler words to sound more confident.",
                poor: "Speech clarity needs work. Practice speaking more slowly and deliberately, and work on reducing filler words."
            }
        };

        const category = feedback[metric];
        if (!category) return '';

        if (score >= 85) return category.excellent;
        if (score >= 70) return category.good;
        if (score >= 50) return category.fair;
        return category.poor;
    }

    generateDetailedReport(eyeContactPercentage, speechAnalytics) {
        const eyeContactScore = this.calculateEyeContactScore(eyeContactPercentage);
        const paceScore = this.calculatePaceScore(speechAnalytics.wpm);
        const fillerScore = this.calculateFillerScore(parseFloat(speechAnalytics.fillerPercentage));
        const clarityScore = this.calculateClarityScore({
            wpm: speechAnalytics.wpm,
            fillerPercentage: parseFloat(speechAnalytics.fillerPercentage),
            wordCount: speechAnalytics.wordCount
        });
        const overallScore = this.calculateOverallScore(eyeContactPercentage, speechAnalytics);

        return {
            overall: {
                score: overallScore,
                grade: this.getScoreGrade(overallScore),
                label: this.getScoreLabel(overallScore)
            },
            eyeContact: {
                score: eyeContactScore,
                percentage: Math.round(eyeContactPercentage),
                feedback: this.generateFeedback('eyeContact', eyeContactScore)
            },
            pace: {
                score: paceScore,
                wpm: speechAnalytics.wpm,
                feedback: this.generateFeedback('pace', paceScore, { wpm: speechAnalytics.wpm })
            },
            fillers: {
                score: fillerScore,
                count: speechAnalytics.totalFillers,
                percentage: speechAnalytics.fillerPercentage,
                topFillers: speechAnalytics.topFillers,
                feedback: this.generateFeedback('fillers', fillerScore, { count: speechAnalytics.totalFillers })
            },
            clarity: {
                score: clarityScore,
                feedback: this.generateFeedback('clarity', clarityScore)
            },
            stats: {
                wordCount: speechAnalytics.wordCount,
                pauseCount: speechAnalytics.pauseCount
            }
        };
    }
}
