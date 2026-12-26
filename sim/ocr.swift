import Vision
import Foundation
// 꾸며 낸 송금 카드 그림을 아이폰과 같은 글자 읽기로 읽어 본다
for f in CommandLine.arguments.dropFirst() {
    let r = VNRecognizeTextRequest(); r.recognitionLanguages = ["ko-KR", "en-US"]; r.recognitionLevel = .accurate
    try? VNImageRequestHandler(url: URL(fileURLWithPath: f)).perform([r]); print("OCR \(f)"); for o in r.results ?? [] { print("OCR| \(o.topCandidates(1).first?.string ?? "")") }
}
