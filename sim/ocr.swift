import Vision
import Foundation
// 꾸며 낸 송금 카드 그림을 아이폰과 같은 글자 읽기로 읽어 본다
for f in CommandLine.arguments.dropFirst() { for level in [VNRequestTextRecognitionLevel.accurate, .fast] { for cpu in [false, true] {
    let r = VNRecognizeTextRequest(); r.recognitionLanguages = ["ko-KR", "en-US"]; r.recognitionLevel = level; r.usesCPUOnly = cpu
    print("OCR \(f) \(level.rawValue) \(cpu)"); do { try VNImageRequestHandler(url: URL(fileURLWithPath: f)).perform([r]) } catch { print("OCR! \(error)") }
    for o in r.results ?? [] { print("OCR| \(o.topCandidates(1).first?.string ?? "")") }
} } }
