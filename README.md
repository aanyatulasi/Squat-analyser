# Squat Analyzer with Pose Estimation

A web application that uses MediaPipe Pose to analyze squat form and provide real-time feedback on your exercise technique.

## Features

- Real-time pose detection using MediaPipe
- Squat form analysis (hip angle, knee angle, back angle)
- Repetition counter
- Form feedback and corrections
- Webcam and video upload support

## Getting Started

### Prerequisites

- Modern web browser (Chrome, Firefox, Safari, or Edge)
- Webcam (for live analysis)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/aanyatulasi/Squat-analyser.git
   cd Squat-analyser
   ```

2. Open `index.html` in your web browser

### Usage

1. Click "Start Webcam" to use your camera
   - Or click "Upload Video" to analyze a recorded video
2. Stand in view of the camera
3. Perform squats
4. View real-time feedback on your form

## How It Works

The application uses MediaPipe's Pose model to detect 33 key body landmarks. It then calculates:
- Hip angle
- Knee angle
- Back angle

Based on these measurements, it provides feedback on your squat form and counts repetitions.

## Technologies Used

- HTML5, CSS3, JavaScript
- [MediaPipe Pose](https://google.github.io/mediapipe/solutions/pose)
- [MediaPipe Drawing Utilities](https://google.github.io/mediapipe/solutions/drawing_utils)

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is open source and available under the [MIT License](LICENSE).

## Acknowledgments

- [MediaPipe](https://mediapipe.dev/) for the amazing pose estimation technology
- [Google AI](https://ai.google/) for the research behind MediaPipe
