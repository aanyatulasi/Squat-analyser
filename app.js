// Main application script for Pose Estimation Squat Analyzer

// DOM Elements
const videoElement = document.getElementById('input-video');
const canvasElement = document.getElementById('output-canvas');
const canvasCtx = canvasElement.getContext('2d');
const startWebcamBtn = document.getElementById('start-webcam');
const videoUpload = document.getElementById('video-upload');

// UI Update Elements
const phaseElement = document.getElementById('phase');
const hipAngleElement = document.getElementById('hip-angle');
const kneeAngleElement = document.getElementById('knee-angle');
const backAngleElement = document.getElementById('back-angle');
const repCountElement = document.getElementById('rep-count');

// Application state
let pose = null;
let currentStream = null;
let animationFrameId = null;
let lastVideoTime = -1;

// MediaPipe Pose connections for drawing the skeleton
const POSE_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 7], [0, 4], [4, 5], [5, 6], [6, 8],
    [9, 10], [11, 12], [11, 13], [13, 15], [15, 17], [15, 19], [15, 21],
    [17, 19], [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20],
    [11, 23], [12, 24], [23, 24], [23, 25], [24, 26], [25, 27], [26, 28],
    [27, 29], [28, 30], [29, 31], [30, 32], [27, 31], [28, 32]
];

// Process pose detection results
function processPoseResults(results) {
    // Debug: Check if we have results
    console.log('Pose results:', results);
    
    // Clear the canvas without filling it
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    
    // Draw pose landmarks if detected
    if (results.poseLandmarks) {
        console.log(`Found ${results.poseLandmarks.length} landmarks`);
        
        // Draw a simple circle as a test (should appear in top-left corner)
        canvasCtx.fillStyle = 'blue';
        canvasCtx.beginPath();
        canvasCtx.arc(50, 50, 10, 0, 2 * Math.PI);
        canvasCtx.fill();
        
        // Try to get the drawing functions from different possible locations
        const drawUtils = window.drawingUtils || window;
        const drawConnectors = drawUtils.drawConnectors || window.drawConnectors;
        const drawLandmarks = drawUtils.drawLandmarks || window.drawLandmarks;
        
        console.log('Drawing utils:', { drawConnectors: !!drawConnectors, drawLandmarks: !!drawLandmarks });
        
        // Draw connections if available
        if (typeof drawConnectors === 'function') {
            console.log('Drawing connectors...');
            drawConnectors(
                canvasCtx, 
                results.poseLandmarks, 
                POSE_CONNECTIONS,
                {color: '#00FF00', lineWidth: 4}
            );
        } else {
            console.error('drawConnectors function not found!');
        }
        
        // Draw landmarks if available
        if (typeof drawLandmarks === 'function') {
            console.log('Drawing landmarks...');
            drawLandmarks(
                canvasCtx, 
                results.poseLandmarks,
                {color: '#FF0000', radius: 6}
            );
        } else {
            console.error('drawLandmarks function not found!');
        }
    }
}

// Initialize MediaPipe Pose
async function setupMediaPipePose() {
    return new Promise(async (resolve) => {
        try {
            // Make sure drawing utils are available
            if (typeof drawConnectors === 'undefined' || typeof drawLandmarks === 'undefined') {
                console.error('Drawing utilities not loaded!');
                // Try to load them dynamically
                await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js');
            }

            // Create a new Pose instance with the required configuration
            pose = new Pose({
                locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
            });

            // Configure the pose solution
            await pose.setOptions({
                modelComplexity: 1,  // 1=Full model (good balance of speed/accuracy)
                smoothLandmarks: true,
                enableSegmentation: false,
                minDetectionConfidence: 0.5,
                minTrackingConfidence: 0.5
            });

            // Set up the callback for when we get pose detection results
            pose.onResults(processPoseResults);
            
            console.log('MediaPipe Pose initialized successfully');
            resolve(true);
        } catch (error) {
            console.error('Error initializing MediaPipe Pose:', error);
            resolve(false);
        }
    });
}

// Helper function to load scripts dynamically
function loadScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = () => {
            console.log(`Script loaded: ${src}`);
            resolve();
        };
        script.onerror = (error) => {
            console.error(`Error loading script: ${src}`, error);
            reject(error);
        };
        document.head.appendChild(script);
    });
}

// Initialize the application
async function init() {
    try {
        // Set up initial canvas size
        updateCanvasSize();
        
        // Handle window resize with debounce
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(handleResize, 200);
        });
        
        // Set up webcam button
        startWebcamBtn.addEventListener('click', startWebcam);
        
        // Set up video upload
        videoUpload.addEventListener('change', handleVideoUpload);
        
        // Load MediaPipe Pose library
        await setupMediaPipePose();
        
        console.log('Application initialized successfully');
        
    } catch (error) {
        console.error('Error initializing application:', error);
        alert(`Error initializing application: ${error.message}`);
    }
}

// Start webcam
async function startWebcam() {
    try {
        console.log('Starting webcam...');
        
        // Stop any existing video/stream
        if (currentStream) {
            currentStream.getTracks().forEach(track => track.stop());
            currentStream = null;
        }
        
        // Clear any existing animation frame
        if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
        }
        
        // Reset video element
        videoElement.pause();
        videoElement.src = '';
        videoElement.srcObject = null;
        
        // Get user media
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: 'user'
            },
            audio: false
        });
        
        // Store the stream
        currentStream = stream;
        videoElement.srcObject = stream;
        
        // Wait for video to be ready
        await new Promise((resolve) => {
            videoElement.onloadedmetadata = () => {
                videoElement.play().then(resolve);
            };
        });
        
        console.log(`Webcam started at ${videoElement.videoWidth}x${videoElement.videoHeight}`);
        
        // Set canvas size to match video dimensions
        updateCanvasSize();
        
        // Start pose detection
        detectPose();
        
    } catch (error) {
        console.error('Error accessing webcam:', error);
        alert(`Could not access webcam: ${error.message}`);
    }
}

// Handle video upload
async function handleVideoUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    console.log('Video file selected:', file.name);
    
    try {
        // Stop any existing video/stream
        if (currentStream) {
            currentStream.getTracks().forEach(track => track.stop());
            currentStream = null;
        }
        
        // Clear any existing animation frame
        if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
        }
        
        // Reset video element
        videoElement.pause();
        videoElement.src = '';
        videoElement.srcObject = null;
        
        // Create object URL for the video file
        const videoURL = URL.createObjectURL(file);
        videoElement.src = videoURL;
        
        // Wait for video metadata to load
        await new Promise((resolve, reject) => {
            videoElement.onloadedmetadata = resolve;
            videoElement.onerror = () => reject(new Error('Failed to load video metadata'));
        });
        
        // Set canvas size to match video dimensions
        updateCanvasSize();
        
        // Start playing the video
        try {
            await videoElement.play();
            console.log(`Video playing at ${videoElement.videoWidth}x${videoElement.videoHeight}`);
            
            // Start pose detection
            detectPose();
        } catch (playError) {
            console.error('Error playing video:', playError);
            // If autoplay was prevented, show a play button
            videoElement.controls = true;
            videoElement.addEventListener('play', () => {
                videoElement.controls = false;
                detectPose();
            }, { once: true });
        }
        
    } catch (error) {
        console.error('Error handling video upload:', error);
        alert(`Error: ${error.message}`);
    }
}

// Update canvas size to match the displayed video dimensions
function updateCanvasSize() {
    // Get the actual displayed size of the video
    const rect = videoElement.getBoundingClientRect();
    
    // Set canvas display size to match video display size
    canvasElement.style.width = `${rect.width}px`;
    canvasElement.style.height = `${rect.height}px`;
    
    // Set the internal canvas size to match the display size
    // No need to account for devicePixelRatio as we're working with display pixels
    canvasElement.width = rect.width;
    canvasElement.height = rect.height;
    
    console.log(`Canvas size updated to: ${rect.width}x${rect.height}`);
}

// Handle window resize
function handleResize() {
    if (!videoElement.paused) {
        updateCanvasSize();
    }
}

// Start processing video frames for pose detection
function detectPose() {
    // Only process if video is playing and we have a valid time
    if (videoElement.paused || videoElement.ended || !pose) {
        animationFrameId = requestAnimationFrame(detectPose);
        return;
    }
    
    // Only process if we have a new frame
    if (videoElement.currentTime !== lastVideoTime) {
        lastVideoTime = videoElement.currentTime;
        
        // Send the current video frame to MediaPipe for pose detection
        pose.send({ image: videoElement });
    }
    
    // Continue the animation loop
    animationFrameId = requestAnimationFrame(detectPose);
}

// Start the application when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', init);
