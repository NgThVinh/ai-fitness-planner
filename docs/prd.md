# Product Requirements Document (PRD)

## KINETIQ — AI Workout Concierge

| Thuộc tính | Giá trị |
|---|---|
| Trạng thái | Product direction agreed — PRD draft for implementation planning |
| Phiên bản | 0.4 |
| Ngày cập nhật | 14/12/2026 |
| Product owner | TBD |
| Nền tảng mục tiêu | Cross-platform mobile app (iOS / Android); framework TBD, evaluate Tauri 2; backend API |
| Thị trường khởi đầu | Việt Nam first; ưu tiên tiếng Việt và trải nghiệm metric; giai đoạn đầu phục vụ development/private testing, chưa có kế hoạch public release gần hạn |
| Thay đổi chính so với v0.3 | Thay JourneyPlan bằng JourneyVersion; version hóa toàn bộ snapshot của Lộ trình, bao gồm Phase, WorkoutSchedule và GuidancePlan; thống nhất cách gọi Journey bằng tiếng Việt là Lộ trình |

> **Quyết định sản phẩm đã chốt:** KINETIQ không phải ứng dụng bắt người dùng quản lý checklist tập luyện. Sản phẩm là một **AI Workout Concierge** — hiểu mục tiêu, lên lộ trình và lịch tập, cung cấp hướng dẫn sinh hoạt phù hợp, giải thích bài tập, xử lý thay đổi và duy trì kế hoạch phù hợp với hoàn cảnh thực tế. Người dùng tập trung vào việc tập; việc ghi nhận dữ liệu cá nhân là tự nguyện và không phải điều kiện để Lộ trình hoạt động.

> **Quy ước thuật ngữ:** Trong toàn bộ nội dung và giao diện tiếng Việt, `Journey` được hiển thị thống nhất là **Lộ trình**. Tên entity/API trong code vẫn giữ `Journey`.

---

## 1. Tóm tắt sản phẩm

KINETIQ giúp người dùng biến mục tiêu tập luyện thành một kế hoạch cá nhân hóa gồm nhiều giai đoạn, lịch tập và hướng dẫn sinh hoạt hỗ trợ mục tiêu. AI Agent được thiết kế như một module riêng trong kiến trúc ứng dụng. Ở giai đoạn hiện tại, module này chỉ cung cấp một chatbot thông thường có khả năng đọc một số dữ liệu Journey và gọi bộ tool cơ bản; chưa triển khai agent orchestration phức tạp hoặc deploy thành service độc lập. Về sau, module có thể được tách thành một service riêng mà không cần thay đổi domain model của Lộ trình.

Sản phẩm không yêu cầu người dùng đánh dấu hoàn thành từng buổi tập hoặc cập nhật tracking sau mỗi lần tập. Ứng dụng có thể cho phép người dùng chủ động chia sẻ thông tin hoặc ghi chú về hoàn cảnh và thói quen, nhưng đây là dữ liệu tự nguyện để cá nhân hóa tư vấn, không phải điều kiện để duy trì lộ trình.

Giá trị sản phẩm đến từ hai năng lực kết hợp:

1. **Journey Versionning:** chuyển mục tiêu thành một kế hoạch có cấu trúc, kết hợp Workout Schedule và Guidance Plan.
2. **User Context Intelligence:** hiểu thông tin nền, thói quen và cập nhật tự nguyện của người dùng để AI tư vấn và điều chỉnh kế hoạch có căn cứ.

AI Agent là một module ứng dụng độc lập về ranh giới kiến trúc, chịu trách nhiệm hội thoại và gọi tool. Ở MVP, đây là chatbot đơn giản chứ chưa phải một hệ thống autonomous agent. Module hiện chạy cùng backend deployment thông qua các interface nội bộ; việc tách thành service riêng là định hướng tương lai, không phải yêu cầu triển khai hiện tại.

### 1.1 Product statement

> KINETIQ là một quản gia luyện tập cá nhân: hiểu mục tiêu, lên lộ trình và lịch tập, giải thích bài tập, đưa ra hướng dẫn sinh hoạt phù hợp, xử lý thay đổi và giữ kế hoạch luôn phù hợp — để người dùng tập trung vào việc tập, không phải quản lý việc tập.

### 1.2 Core product loop

**Understand → Plan → Guide → Adapt**

1. **Understand:** hiểu mục tiêu, trình độ, sở thích, lịch sinh hoạt, điều kiện tập luyện và những ràng buộc người dùng tự nguyện chia sẻ.
2. **Plan:** tạo Lộ trình (Journey) với một JourneyVersion ban đầu; snapshot này gồm các Phase, WorkoutSchedule và GuidancePlan. Người dùng xem và duyệt version trước khi kích hoạt.
3. **Guide:** giúp người dùng biết hôm nay nên tập gì, bài tập thực hiện như thế nào và có những lưu ý sinh hoạt nào liên quan.
4. **Adapt:** xử lý thay đổi về thời gian, thiết bị, địa điểm, thể trạng tự khai báo hoặc mục tiêu; đề xuất và cập nhật kế hoạch theo quyền đã được người dùng cấp.

Không có bước Track bắt buộc trong core loop.

### 1.3 Nguyên tắc trạng thái

- Một buổi tập đã qua thời gian dự kiến nhưng không có phản hồi vẫn chỉ là một buổi tập đã được lên lịch trong quá khứ.
- Không tự suy luận người dùng đã tập, bỏ tập, hoàn thành hay thất bại chỉ dựa trên thời gian.
- Không tính completion rate, streak hoặc Goal achievement từ dữ liệu không được người dùng xác nhận hay nguồn được cho phép.
- Người dùng có thể tự nguyện cung cấp phản hồi, nhưng phản hồi đó phục vụ cá nhân hóa và xem xét kế hoạch, không trở thành một nghĩa vụ check-in.

### 1.4 Định vị MVP

MVP tập trung vào **lập kế hoạch tập luyện và hướng dẫn sinh hoạt cơ bản cho người mới bắt đầu hoặc người quay lại tập luyện**. Nội dung dinh dưỡng trong MVP ở mức giáo dục và gợi ý thói quen tổng quát; không xây dựng chế độ ăn điều trị, chẩn đoán hoặc can thiệp y tế.

Kiến trúc nên đủ mở rộng để tiếp nhận dữ liệu từ wearable hoặc nền tảng sức khỏe ở giai đoạn sau, nhưng không yêu cầu tích hợp thiết bị trong MVP.

---

## 2. Vấn đề và cơ hội

### 2.1 Vấn đề người dùng

Người dùng có thể hỏi AI để nhận lời khuyên tập luyện, nhưng thường phải tự biến câu trả lời thành lịch, tìm hiểu cách thực hiện bài tập, cân nhắc các lưu ý sinh hoạt và tự xử lý khi lịch thực tế thay đổi.

Các vấn đề chính:

- Câu trả lời AI thường là văn bản rời rạc, khó duy trì thành một kế hoạch nhất quán.
- Lịch tập và các lưu ý hỗ trợ mục tiêu như dinh dưỡng, phục hồi, ngủ hoặc vận động nhẹ thường bị tách rời.
- Người dùng phải tự tìm kiếm nội dung giải thích bài tập hoặc kiểm tra bài thay thế.
- Khi thiếu thời gian, thiếu thiết bị, đi công tác hoặc thay đổi lịch sinh hoạt, người dùng phải tự tái cấu trúc kế hoạch.
- Một số ứng dụng fitness yêu cầu người dùng nhập dữ liệu quá thường xuyên, làm tăng ma sát trong quá trình tập luyện.
- AI khó cá nhân hóa sâu nếu không có cơ chế lưu trữ thông tin nền, thói quen và các cập nhật tự nguyện theo thời gian.

### 2.2 Cơ hội sản phẩm

Tạo một hệ thống mà người dùng có thể giao phần việc lập kế hoạch và quản lý kế hoạch cho AI. Thay vì yêu cầu người dùng báo cáo mọi hoạt động, hệ thống hiểu thông tin được chia sẻ tự nguyện, giải thích khi cần thêm dữ liệu và dùng dữ liệu đó để tăng chất lượng kế hoạch.

### 2.3 Khác biệt sản phẩm

| Fitness tracker / workout logger | AI Workout Concierge |
|---|---|
| Tập trung ghi nhận hoạt động đã thực hiện | Tập trung giúp người dùng biết nên làm gì tiếp theo |
| Khuyến khích check-in sau mỗi buổi | Không yêu cầu cập nhật sau buổi tập |
| Dữ liệu chủ yếu phục vụ thống kê quá khứ | Context phục vụ cá nhân hóa kế hoạch và tư vấn tương lai |
| Người dùng tự điều chỉnh phần lớn lịch | AI có thể đề xuất và thực hiện điều chỉnh có kiểm soát |
| Nội dung tập luyện thường là một phần riêng | Lịch tập và hướng dẫn sinh hoạt cùng nằm trong Lộ trình |

---

## 3. Mục tiêu sản phẩm và nguyên tắc thiết kế

### 3.1 Product goals

1. Người dùng có thể mô tả mục tiêu bằng ngôn ngữ tự nhiên và nhận được một Journey có cấu trúc.
2. Một Journey bao gồm cả lịch tập và hướng dẫn sinh hoạt liên quan, không chỉ là danh sách buổi tập.
3. Người dùng nhanh chóng biết hôm nay nên tập gì và cần lưu ý điều gì.
4. Người dùng có thể mở nội dung giải thích bài tập ngay tại tên bài tập trong giao diện.
5. Người dùng có thể yêu cầu AI xử lý thay đổi lịch, thời lượng, độ khó, thiết bị hoặc điều kiện sinh hoạt.
6. AI sử dụng thông tin nền và thói quen do người dùng tự nguyện cung cấp để cá nhân hóa lời khuyên.
7. Việc chia sẻ context và ghi nhận trạng thái luôn là tự nguyện; không phải điều kiện để Lộ trình hoạt động.
8. Các thay đổi quan trọng có thể được xem trước, xác nhận và truy vết.

### 3.2 Non-goals

MVP không nhằm:

- Bắt buộc người dùng hoàn thành Task hoặc tracking sau mỗi buổi tập.
- Tính completion rate, streak hoặc mức độ thành công của người dùng từ checkbox hay dữ liệu không xác thực.
- Suy luận một buổi tập đã hoàn thành hoặc bị bỏ lỡ chỉ vì thời gian trong lịch đã qua.
- Chẩn đoán bệnh, dự đoán bệnh hoặc đưa ra phác đồ điều trị.
- Đề xuất bắt đầu, dừng hoặc thay đổi thuốc.
- Thay thế bác sĩ, chuyên gia vật lý trị liệu hoặc huấn luyện viên chuyên môn.
- Theo dõi y tế liên tục hoặc xử lý tình huống cấp cứu.
- Yêu cầu người dùng nhập calorie, cân nặng, giấc ngủ hoặc dữ liệu sinh trắc hằng ngày.
- Xây dựng hệ thống nutrition tracking/calorie counting chuyên sâu trong MVP.
- Tích hợp mọi wearable hoặc nguồn dữ liệu sức khỏe ngay từ đầu.
- Xây dựng social feed, leaderboard, badge hoặc gamification dựa trên check-in.
- Xây dựng nền tảng Journey tổng quát cho học tập, công việc và productivity trong MVP.

### 3.3 Product principles

- **Concierge, not tracker:** giảm công việc quản lý cho người dùng; không biến việc cập nhật app thành một phần bắt buộc của buổi tập.
- **Plan-first, not chat-first:** Lộ trình (Journey) và JourneyVersion là trung tâm dữ liệu; chat là một trong các phương thức tương tác.
- **Daily guidance, not daily tasks:** hướng dẫn sinh hoạt cung cấp thông tin và gợi ý; không mặc định là checklist phải hoàn thành.
- **Context with purpose:** chỉ hỏi thông tin khi có lý do và giải thích giá trị của thông tin đó.
- **Voluntary by default:** người dùng kiểm soát dữ liệu nào được lưu và dùng cho cá nhân hóa.
- **Explainable recommendations:** AI giải thích vì sao đề xuất một lịch hoặc lời khuyên, đồng thời thể hiện mức độ chắc chắn phù hợp.
- **Structured output:** AI tạo dữ liệu theo schema, không chỉ tạo văn bản hoặc tự sinh mã frontend.
- **User control:** thay đổi mục tiêu hoặc cấu trúc kế hoạch cần được người dùng xác nhận.
- **Safe by design:** nội dung tập luyện và dinh dưỡng phải nằm trong phạm vi an toàn của sản phẩm; không giả lập chuyên môn y tế.
- **No false progress:** không hiển thị tiến độ hoàn thành nếu không có dữ liệu xác thực hỗ trợ.

---

## 4. Người dùng mục tiêu và use case đầu tiên

### 4.1 Primary persona

**Người mới bắt đầu hoặc quay lại tập luyện**:

- Muốn cải thiện thể lực hoặc xây dựng thói quen tập luyện nhưng chưa biết nên lập kế hoạch thế nào.
- Muốn có lịch cụ thể nhưng không muốn phải quản lý quá nhiều thao tác trong app.
- Cần nội dung giải thích bài tập dễ tiếp cận.
- Có lịch sinh hoạt, điều kiện thiết bị và thời gian tập thay đổi.
- Muốn AI giúp điều chỉnh kế hoạch khi thực tế không giống dự kiến.

### 4.2 Secondary persona

**Người đã có kinh nghiệm tập luyện nhưng muốn tiết kiệm thời gian quản lý**:

- Đã biết một số bài tập nhưng muốn lịch có cấu trúc.
- Muốn đổi lịch, thay bài hoặc điều chỉnh thời lượng nhanh.
- Có thể muốn cung cấp context về thiết bị, lịch làm việc, sở thích hoặc các yếu tố ảnh hưởng đến việc tập.

### 4.3 Initial use cases

1. Tạo kế hoạch tập 3 buổi mỗi tuần trong 4 tuần.
2. Tạo kế hoạch tập tại nhà cho người mới, thời lượng mỗi buổi khoảng 20–30 phút.
3. Xây dựng kế hoạch chạy bộ theo một mục tiêu và thời hạn phù hợp.
4. Xem hôm nay cần tập gì và các lưu ý sinh hoạt liên quan.
5. Mở hướng dẫn một bài tập từ tên bài tập trong lịch.
6. Yêu cầu rút ngắn buổi tập vì chỉ còn 20 phút.
7. Thay bài tập do không có thiết bị hoặc không phù hợp với điều kiện hiện tại.
8. Điều chỉnh lịch khi đi công tác, đổi giờ làm hoặc thay đổi thời gian rảnh.
9. Cung cấp tự nguyện thông tin về thói quen ngủ, ăn uống, lịch làm việc hoặc sở thích để AI cá nhân hóa tốt hơn.
10. Yêu cầu AI giải thích vì sao lịch hoặc lời khuyên được đề xuất.

### 4.4 Ví dụ Goal mặc định dùng trong PRD

**Build a consistent workout habit**

- Goal type: `frequency`
- Intended frequency: 3 workout sessions / week
- Planning horizon: 4 weeks
- Fitness level: beginner
- Preferred setting: at home
- Preferred session duration: 20–30 minutes

Đây là mục tiêu định hướng cho việc lập kế hoạch. App không tự xác nhận người dùng đã tập đủ ba buổi trong tuần nếu người dùng không cung cấp thông tin hoặc không có nguồn dữ liệu được cấp quyền.

---

## 5. Phạm vi chức năng MVP

### 5.1 In scope

| ID | Capability | Mô tả | Priority |
|---|---|---|---|
| FR-01 | Onboarding & Context Profile | Thu thập thông tin nền tối thiểu: kinh nghiệm, sở thích, điều kiện tập, thời gian rảnh và ràng buộc do người dùng tự nguyện cung cấp | P0 |
| FR-02 | Goal Capture | Nhận mục tiêu bằng ngôn ngữ tự nhiên; trích xuất mục tiêu, định hướng đo lường và thời hạn nếu có | P0 |
| FR-03 | Clarification | Hỏi bổ sung khi thiếu thông tin thiết yếu để lập kế hoạch an toàn và khả thi | P0 |
| FR-04 | Journey Generation | Tạo Lộ trình (Journey) và JourneyVersion đầu tiên; mỗi version chứa Phase, WorkoutSchedule và GuidancePlan | P0 |
| FR-05 | JourneyVersion Preview & Approval | Cho phép xem, chỉnh sửa draft JourneyVersion và duyệt trước khi kích hoạt version | P0 |
| FR-06 | Today View | Hiển thị buổi tập kế tiếp/trong ngày và các GuidanceItem liên quan | P0 |
| FR-07 | Exercise Content Retrieval & Explanation | Tìm kiếm và giải thích bài tập từ nguồn web trong giai đoạn hiện tại; hiển thị nguồn tham khảo, không mặc định coi kết quả tìm kiếm là nội dung đã được kiểm duyệt nội bộ | P0 |
| FR-08 | AI Chatbot & Basic Tools | Chatbot trả lời câu hỏi thông thường và gọi bộ tool tối thiểu để đọc Journey/Today Plan, tìm kiếm web, tạo Journey draft và đề xuất thay đổi kế hoạch | P0 |
| FR-09 | Schedule Adaptation | Đổi lịch, rút ngắn buổi, thay bài, điều chỉnh độ khó hoặc điều kiện tập | P0 |
| FR-10 | JourneyVersion Revision & Approval | Tạo snapshot version mới và lưu PlanRevision; yêu cầu xác nhận với thay đổi quan trọng | P0 |
| FR-11 | Context Capture & Management | Người dùng tự nguyện cung cấp context qua hội thoại hoặc Profile; xem, xác nhận, sửa và xóa thông tin đã lưu | P0 |
| FR-12 | Basic Context Retrieval | Truy xuất context liên quan theo từng yêu cầu của AI Agent | P0 |
| FR-13 | Guidance Plan | Tạo hướng dẫn sinh hoạt theo ngày, giai đoạn hoặc tình huống; không yêu cầu hoàn thành | P0 |
| FR-14 | Optional User Feedback | Cho phép người dùng tự nguyện chia sẻ cảm nhận hoặc thông tin ngắn hạn để điều chỉnh kế hoạch | P1 |
| FR-15 | Derived Insights | Phát hiện một số khuynh hướng từ dữ liệu đủ điều kiện và giải thích nguồn dữ liệu | P1 |
| FR-16 | Reminders | Nhắc lịch theo cấu hình và sự đồng ý của người dùng | P1 |
| FR-17 | Context History & Audit UI | Cho phép xem lịch sử cập nhật context và lịch sử thay đổi kế hoạch | P1 |
| FR-18 | Health Platform Integration | Kết nối Apple Health/Health Connect hoặc wearable theo quyền riêng | P2 |

### 5.2 Out of scope

- Mandatory Task completion hoặc check-in sau mỗi buổi tập.
- TrackingEntry như điều kiện bắt buộc cho Journey.
- Completion percentage dựa trên checkbox hoặc lịch đã qua.
- Tự động đánh dấu `completed`, `missed` hoặc `not_achieved` khi không có phản hồi.
- Daily food diary, calorie counting và macro tracking bắt buộc.
- Sleep score hoặc recovery score tự xây dựng từ dữ liệu thiếu căn cứ.
- Wearable integration trong MVP.
- Chẩn đoán, dự đoán bệnh hoặc hướng dẫn điều trị.
- Social feed, community, leaderboard, achievement và streak gamification.
- Coach marketplace.
- Nội dung nutrition cá nhân hóa mang tính điều trị.

---

## 6. Core domain model

### 6.1 Tổng quan

Domain model cốt lõi có hai nhóm nghiệp vụ chính:

1. **User Context:** dữ liệu người dùng tự nguyện cung cấp và insight được suy luận có căn cứ.
2. **Goal & Journey:** mục tiêu và Lộ trình tổng thể. `Goal` và `Journey` là các aggregate root ổn định; `GoalVersion` lưu snapshot mục tiêu, còn `JourneyVersion` lưu snapshot bất biến của toàn bộ cấu trúc Lộ trình tại một thời điểm.

`JourneyVersion` thay thế entity `JourneyPlan`. Không duy trì đồng thời hai lớp version hóa cho cùng một cấu trúc kế hoạch. Mỗi JourneyVersion chứa các Phase, một WorkoutSchedule và một GuidancePlan (một trong hai plan con có thể rỗng nếu không phù hợp).

**AI Agent là application module, không phải nhóm entity/aggregate trong core domain model.** Module này tương tác với hai nhóm domain thông qua application/backend APIs và có thể được tách thành service riêng trong tương lai.

Không sử dụng `Task`, `TrackingEntry` hoặc `PersonalLog` làm entity lõi trong kiến trúc mới.

### 6.2 Entity relationship overview

```mermaid
erDiagram
    USER ||--|| USER_CONTEXT : owns
    USER_CONTEXT ||--o{ CONTEXT_FACT : contains
    USER_CONTEXT ||--o{ HABIT_PATTERN : contains
    USER_CONTEXT ||--o{ CONTEXT_OBSERVATION : contains
    USER_CONTEXT ||--o{ DERIVED_INSIGHT : contains
    USER_CONTEXT ||--o{ CONTEXT_PERMISSION : governs

    USER ||--o{ GOAL : defines
    GOAL ||--o{ GOAL_VERSION : versions
    GOAL ||--o{ JOURNEY : pursued_through
    GOAL_VERSION ||--o{ JOURNEY_VERSION : informs
    JOURNEY ||--o{ JOURNEY_VERSION : versions
    JOURNEY_VERSION ||--o{ PHASE : contains
    JOURNEY_VERSION ||--|| WORKOUT_SCHEDULE : includes
    JOURNEY_VERSION ||--|| GUIDANCE_PLAN : includes
    WORKOUT_SCHEDULE ||--o{ WORKOUT_SESSION : schedules
    WORKOUT_SESSION }o--o{ EXERCISE : contains
    GUIDANCE_PLAN ||--o{ GUIDANCE_ITEM : contains
    JOURNEY ||--o{ PLAN_REVIEW_CHECKPOINT : defines
    JOURNEY_VERSION o|--o{ PLAN_REVIEW_CHECKPOINT : scoped_to
    JOURNEY ||--o{ PLAN_REVISION : records
    JOURNEY_VERSION o|--o{ PLAN_REVISION : from_version
    JOURNEY_VERSION o|--o{ PLAN_REVISION : to_version

    CONTEXT_OBSERVATION }o--o| JOURNEY : may_relate_to
    CONTEXT_OBSERVATION }o--o| WORKOUT_SESSION : may_relate_to
    DERIVED_INSIGHT }o--o{ CONTEXT_FACT : derived_from
    DERIVED_INSIGHT }o--o{ HABIT_PATTERN : derived_from
    DERIVED_INSIGHT }o--o{ CONTEXT_OBSERVATION : derived_from
```

Ghi chú:

- Một `Journey` gắn với một Goal chính trong MVP và đại diện cho danh tính/vòng đời ổn định của một Lộ trình.
- Một Journey có nhiều `JourneyVersion`; chỉ một version được active tại một thời điểm.
- `JourneyVersion` là snapshot của toàn bộ cấu trúc Lộ trình tại thời điểm tạo, bao gồm Phase, WorkoutSchedule và GuidancePlan.
- Các bản ghi Phase, WorkoutSession và GuidanceItem thuộc về đúng JourneyVersion chứa chúng; không được dùng tham chiếu sang Phase của version khác.
- JourneyVersion đã active là bất biến. Mọi thay đổi được lưu phải tạo candidate JourneyVersion mới; PlanRevision ghi nhận lý do và các đối tượng bị thay đổi.
- Một ngày có thể có WorkoutSession, GuidanceItem hoặc cả hai. Ngày nghỉ không bắt buộc có WorkoutSession.
- Context có thể được dùng xuyên suốt nhiều Journey, nhưng chỉ truy xuất phần liên quan đến yêu cầu hiện tại.

### 6.3 UserContext

`UserContext` là aggregate quản lý thông tin về người dùng. Không nên lưu tất cả thành một JSON blob không có provenance; các nhóm thông tin quan trọng cần có schema, nguồn, thời điểm và phạm vi sử dụng.

| Field | Ý nghĩa |
|---|---|
| `user_context_id` | Định danh context aggregate |
| `preferred_language` | Ngôn ngữ tạo nội dung AI do người dùng chọn, theo BCP 47. Mặc định `vi`. API dùng `preferredLanguage`. |
| `user_id` | Chủ sở hữu |
| `schema_version` | Phiên bản schema context |
| `created_at` | Thời điểm tạo |
| `updated_at` | Thời điểm cập nhật gần nhất |

Các thành phần con được mô tả ở các mục sau.

### 6.4 ContextFact — thông tin nền và sở thích

Lưu thông tin tương đối ổn định được người dùng khai báo hoặc xác nhận.

Ví dụ:

- Kinh nghiệm tập luyện: beginner.
- Thiết bị có thể sử dụng: dumbbell, resistance band.
- Có thể tập vào buổi tối các ngày trong tuần.
- Sở thích ăn uống: vegetarian.
- Không thích bài tập có động tác nhảy.
- Chiều cao/cân nặng nếu người dùng tự nguyện cung cấp và tính năng thực sự cần.

Schema đề xuất:

```text
ContextFact
- id
- user_id
- category
- key
- value
- unit                   // optional
- source                 // user_input, user_confirmed_ai_extraction, integration
- user_confirmed
- confidence
- sensitivity            // ordinary, sensitive, health_related
- purpose_tags           // planning, exercise_adaptation, nutrition_guidance, etc.
- valid_from
- valid_until
- created_at
- updated_at
```

Quy tắc:

- Phân biệt dữ liệu do người dùng khai báo với dữ liệu AI trích xuất.
- Thông tin có ảnh hưởng đáng kể đến an toàn hoặc khuyến nghị cần được xác nhận.
- Có thể lưu lịch sử thay đổi thay vì ghi đè mất thông tin cũ.
- Dữ liệu hết hiệu lực không được mặc định coi là hiện trạng.

### 6.5 HabitPattern — thói quen sinh hoạt

Lưu các hành vi hoặc khung thời gian có tính lặp lại, được người dùng tự nguyện cung cấp hoặc xác nhận.

Ví dụ:

| Thói quen | Dữ liệu ví dụ |
|---|---|
| Giờ ngủ | Thường ngủ khoảng 00:00 và thức dậy khoảng 06:30 |
| Giờ ăn | Thường ăn tối khoảng 20:00–21:00 |
| Công việc | Phần lớn thời gian làm việc trong tư thế ngồi |
| Vận động | Thường đi bộ khi di chuyển |
| Lịch tập | Có thể tập ba buổi mỗi tuần vào buổi tối |

Schema đề xuất:

```text
HabitPattern
- id
- user_id
- category
- behavior
- frequency
- typical_time_window
- typical_days
- variability
- source
- user_confirmed
- confidence
- sensitivity
- valid_from
- valid_until
- last_confirmed_at
- created_at
- updated_at
```

Quy tắc:

- Không tự biến một phát biểu ngắn hạn thành thói quen dài hạn.
- `frequency`, `typical_time_window` và `variability` cần thể hiện mức ước lượng nếu không có dữ liệu đo lường.
- Định kỳ có thể hỏi người dùng xác nhận lại thông tin đã cũ, nhưng không tạo check-in bắt buộc.

### 6.6 ContextObservation — cập nhật ngữ cảnh theo thời điểm

Đây là nơi tiếp nhận những thông tin tự nguyện chia sẻ trước đây có thể bị nhầm với PersonalLog. Entity này không phải tính năng nhật ký độc lập; nó là dữ liệu sự kiện ngắn hạn để AI hiểu hoàn cảnh hiện tại.

Ví dụ:

- “Tuần này tôi phải đi công tác.”
- “Hôm nay tôi ngủ ít.”
- “Gần đây tôi cảm thấy khá mệt.”
- “Phòng gym đang sửa chữa.”
- “Tôi thấy khó chịu ở đầu gối sau khi chạy.”

Schema đề xuất:

```text
ContextObservation
- id
- user_id
- category
- content
- observed_at
- valid_from
- valid_until
- source                 // user_input, user_confirmed_ai_extraction, integration
- sensitivity
- user_confirmed
- related_journey_id     // optional
- related_phase_id       // optional
- related_session_id     // optional
- created_at
```

Quy tắc:

- Observation có thể chỉ hiệu lực trong một ngày hoặc một khoảng thời gian ngắn.
- Không tự động chuyển observation thành ContextFact hoặc HabitPattern.
- Nếu AI muốn chuyển một observation thành thông tin nền/thói quen, cần hỏi xác nhận.
- Observation liên quan triệu chứng/chấn thương phải được xử lý theo safety policy; không suy luận chẩn đoán.

### 6.7 DerivedInsight — insight được suy luận

`DerivedInsight` biểu diễn xu hướng hoặc mối liên hệ được rút ra từ dữ liệu context đủ điều kiện. Đây không phải một sự thật do AI tự khẳng định.

Ví dụ:

- Người dùng thường chọn khung giờ tối là khung giờ khả thi hơn cho buổi tập.
- Các cập nhật gần đây cho thấy người dùng thường bận vào một số ngày nhất định.
- Trong những lần người dùng tự đánh giá ngủ ít, họ thường yêu cầu giảm thời lượng hoặc cường độ buổi tập.

Schema đề xuất:

```text
DerivedInsight
- id
- user_id
- category
- title
- description
- evidence_refs
- observation_window
- sample_count
- confidence
- reasoning_summary
- limitations
- generated_at
- expires_at
- user_feedback          // useful, not_useful, incorrect, unset
- status                 // candidate, active, dismissed, expired
```

Quy tắc:

- Insight phải tham chiếu nguồn dữ liệu và khoảng thời gian quan sát.
- Không mô tả tương quan như quan hệ nhân quả.
- Không tạo insight từ mẫu dữ liệu quá ít hoặc không đại diện.
- Hiển thị độ không chắc chắn bằng ngôn ngữ dễ hiểu, không tạo cảm giác chẩn đoán.
- Người dùng có thể đánh dấu insight sai hoặc không hữu ích; hệ thống phải hỗ trợ dismiss/correct.
- Insight hết hạn hoặc dữ liệu nguồn thay đổi có thể được tính toán lại.

### 6.8 ContextPermission — quyền và mục đích sử dụng

Quản lý sự đồng ý và phạm vi sử dụng dữ liệu context.

Schema đề xuất:

```text
ContextPermission
- id
- user_id
- data_category
- purpose
- status                 // granted, denied, revoked
- granted_at
- revoked_at
- consent_version
- source                  // app_setting, contextual_prompt, platform_permission
```

Nguyên tắc:

- Xin quyền theo nhóm dữ liệu và mục đích cụ thể, không xin quyền tổng quát cho mọi dữ liệu.
- Việc lưu thông tin không đồng nghĩa với quyền sử dụng thông tin đó cho mọi mục đích.
- Người dùng có thể thay đổi quyền hoặc rút lại đồng ý.
- Khi quyền bị rút lại, hệ thống phải ngừng sử dụng dữ liệu thuộc phạm vi đó; quy trình xóa hoặc giữ lại theo nghĩa vụ pháp lý cần được xác định riêng.

### 6.9 Goal và GoalVersion

`Goal` mô tả ý định tổng thể mà người dùng muốn hướng tới. Đây là aggregate root ổn định; các thuộc tính mô tả mục tiêu được lưu theo snapshot `GoalVersion` để giữ lịch sử khi target, frequency hoặc horizon thay đổi.

Các loại Goal:

| Type | Ý nghĩa trong kiến trúc mới | Ví dụ |
|---|---|---|
| `target` | Mục tiêu có giá trị đích để định hướng Lộ trình | Chuẩn bị để có thể chạy 5 km |
| `frequency` | Tần suất mong muốn để thiết kế lịch | Dự kiến tập 3 buổi mỗi tuần |
| `streak` | Mong muốn duy trì hành vi trong một chuỗi thời gian | Muốn duy trì vận động đều đặn trong 7 ngày |
| `completion` | Mong muốn đi hết một chương trình có thời hạn | Theo một chương trình beginner 8 tuần |

Các loại Goal chỉ phục vụ lập kế hoạch. App không tự xác nhận Goal achieved/not achieved nếu không có dữ liệu phù hợp và xác nhận rõ ràng. Nếu người dùng chủ động báo kết quả, hệ thống có thể lưu đó là self-reported outcome trong GoalVersion tương ứng hoặc dữ liệu outcome riêng theo implementation.

Schema đề xuất:

```text
Goal
- goal_id
- user_id
- status                  // draft, active, paused, archived, cancelled, superseded
- current_version_id      // FK to the current GoalVersion belonging to this Goal
- supersedes_goal_id      // optional; links to previous Goal if intent changed
- created_at
- updated_at

GoalVersion
- goal_version_id
- goal_id
- version                 // monotonically increasing within one Goal
- type
- title
- description
- planning_intent
- target_parameters       // optional structured target/frequency/horizon
- preferred_horizon
- self_reported_outcome   // optional; explicitly user-provided only
- effective_from
- change_reason
- created_by              // user, ai
- created_at
```

Quy tắc thay đổi Goal:

1. Đổi giờ, ngày tập, bài tập hoặc thời lượng nhưng ý định Goal không đổi: không tạo GoalVersion mới; tạo JourneyVersion mới nếu nội dung Lộ trình thay đổi.
2. Điều chỉnh target, frequency hoặc horizon nhưng vẫn cùng một mục tiêu: giữ `goal_id`, tạo GoalVersion snapshot mới; JourneyVersion tiếp theo phải tham chiếu GoalVersion mới. Preview và yêu cầu xác nhận.
3. Đổi mục tiêu sang mục tiêu khác về bản chất: tạo Goal mới; Goal cũ được archive/cancel/superseded và liên kết qua `supersedes_goal_id`.
4. Không viết lại lịch sử để thể hiện người dùng đã đạt một mục tiêu mà họ chưa tự xác nhận.
5. Nếu thay đổi chỉ là cập nhật số đo hiện tại do người dùng cung cấp, cập nhật ContextFact/ContextObservation; không mặc định đổi target trong GoalVersion.

### 6.10 Journey

`Journey` là aggregate root đại diện cho một Lộ trình hướng đến một Goal. Journey giữ danh tính và vòng đời ổn định; nội dung kế hoạch có thể thay đổi theo thời gian thông qua các `JourneyVersion`.

```text
Journey
- journey_id
- goal_id
- title
- description
- status                  // draft, active, paused, completed_by_user, cancelled, archived
- start_date
- target_end_date
- timezone
- active_version_id      // nullable; FK to the only active JourneyVersion
- created_by              // ai, user
- created_at
- updated_at
```

Quy tắc:

- `active_version_id` trỏ tới JourneyVersion đang được áp dụng; Journey draft ban đầu có thể chưa có active version.
- `completed_by_user` chỉ dùng khi người dùng chủ động xác nhận đã kết thúc chương trình; không được suy ra tự động từ ngày kết thúc lịch.
- Journey không lưu trực tiếp Phase hoặc nội dung lịch tập/hướng dẫn; các nội dung đó thuộc JourneyVersion.

### 6.11 JourneyVersion

`JourneyVersion` là snapshot đầy đủ của cấu trúc Lộ trình tại một thời điểm. Entity này thay thế `JourneyPlan` trước đây; không duy trì hai entity riêng cùng làm nhiệm vụ version hóa kế hoạch.

```text
JourneyVersion
- journey_version_id
- journey_id
- version                  // monotonically increasing within one Journey; gaps are allowed
- status                   // draft, active, superseded, cancelled
- goal_version_id          // Goal snapshot used to generate this version
- based_on_version_id      // optional; source version for a revision
- effective_from
- effective_until
- planning_assumptions
- change_reason
- generated_by             // ai, user, system
- created_by               // ai, user, system
- approved_by_user_at
- created_at
```

Mỗi JourneyVersion chứa đầy đủ:

- Các `Phase` thuộc version đó.
- Một `WorkoutSchedule`.
- Một `GuidancePlan`.

Quy tắc versioning:

- Chỉ có một JourneyVersion ở trạng thái `active` cho một Journey tại một thời điểm; `Journey.active_version_id` là con trỏ nguồn sự thật.
- JourneyVersion ở trạng thái `draft` có thể được chỉnh sửa trước khi duyệt. Sau khi active, nội dung snapshot (Phase, WorkoutSchedule, WorkoutSession, GuidancePlan và GuidanceItem) là bất biến; chỉ metadata vòng đời như status/effective_until được cập nhật theo state transition.
- Bất kỳ thay đổi được lưu nào ảnh hưởng đến Phase, WorkoutSchedule, WorkoutSession, GuidancePlan hoặc GuidanceItem đều phải tạo JourneyVersion mới; không sửa trực tiếp snapshot active.
- Version mới có thể được tạo từ version active thông qua `based_on_version_id`. Backend sao chép cấu trúc hiện tại thành snapshot candidate rồi chỉ thay đổi phần được yêu cầu.
- Khi người dùng duyệt hoặc khi một thay đổi cục bộ được phép tự động áp dụng sau validation, backend thực hiện trong một transaction: kích hoạt version mới, cập nhật `active_version_id`, đặt version cũ thành `superseded` và đóng `effective_until` phù hợp.
- Version bị từ chối hoặc hủy không được thay đổi version active.
- Việc tạo Journey và version đầu tiên không nhất thiết cần một PlanRevision; PlanRevision dùng để ghi nhận thay đổi so với một version đã tồn tại.

### 6.12 Phase

`Phase` là một giai đoạn nằm bên trong một JourneyVersion, giúp tổ chức Lộ trình theo chủ đề hoặc mục tiêu nhỏ. Phase được version hóa cùng snapshot, không còn là entity độc lập gắn trực tiếp với Lộ trình.

```text
Phase
- phase_id
- journey_version_id
- title
- description
- sequence
- focus
- planned_start_date
- planned_end_date
- display_status          // derived: upcoming, active, passed_by_schedule
```

`display_status` được suy ra từ thời gian kế hoạch; `passed_by_schedule` chỉ thể hiện giai đoạn đã qua theo lịch, không đồng nghĩa với người dùng hoàn thành tất cả hoạt động. Trạng thái review được quản lý bởi PlanReviewCheckpoint. Nếu người dùng muốn bỏ qua hoặc thay đổi Phase, đó là thay đổi cấu trúc Lộ trình và phải tạo JourneyVersion mới. Khi tạo version mới, các Phase cần được sao chép vào snapshot mới; thay đổi Phase không được làm biến đổi các version lịch sử.

### 6.13 WorkoutSchedule và WorkoutSession

`WorkoutSchedule` quản lý các buổi tập được lên lịch. Đây là đơn vị chính cho nội dung có thời điểm cụ thể.

```text
WorkoutSchedule
- workout_schedule_id
- journey_version_id
- timezone
- calendar_rules
- created_at
- updated_at
```

`WorkoutSession` đại diện cho một buổi tập dự kiến.

```text
WorkoutSession
- session_id
- workout_schedule_id
- phase_id                 // optional; Phase in the same JourneyVersion
- scheduled_start_at
- estimated_duration_min
- title
- session_type
- exercise_items
- location
- equipment
- planning_status          // scheduled, rescheduled, cancelled, replaced
- rationale                // optional explanation of placement
- notes                    // optional user-visible note
- created_at
- updated_at
```

Nguyên tắc trạng thái:

- Không có `completed`, `missed` hoặc `skipped` làm trạng thái tự động.
- Buổi tập đã qua thời gian nhưng không có phản hồi vẫn giữ nguyên bản ghi lịch sử với `planning_status` phù hợp.
- Nếu người dùng chủ động báo đã tập, đó là self-reported context; không nhất thiết biến WorkoutSession thành một entity tracking.
- Reschedule không được sửa trực tiếp WorkoutSession thuộc JourneyVersion active. Hệ thống tạo snapshot JourneyVersion mới và PlanRevision; bản ghi lịch sử của version cũ được giữ nguyên.
- `exercise_items` nên tham chiếu tới Exercise catalog hoặc snapshot có version để bảo toàn nội dung của kế hoạch cũ.

### 6.14 Exercise

`Exercise` là nội dung bài tập có thể được tái sử dụng ở nhiều WorkoutSession.

```text
Exercise
- exercise_id
- name
- aliases
- description
- instructions
- media_assets
- video_url
- image_url
- muscle_groups
- equipment
- difficulty
- safety_notes
- content_source
- source_review_status
- locale
- updated_at
```

Yêu cầu:

- Tên bài tập trong UI phải có thể chạm để mở giải thích.
- Trong phase hiện tại, bài tập có thể được truy xuất từ web search; nội dung được lưu trong WorkoutSession cần kèm nguồn tham khảo (tên nguồn, URL, thời điểm truy xuất) và phân biệt với nội dung đã review nội bộ.
- Link video/hình ảnh cần có nguồn, được kiểm tra mức độ liên quan và phù hợp với bài tập; không tạo URL giả hoặc khẳng định có video nếu chưa có nội dung.
- Nội dung hướng dẫn cần thống nhất tên bài tập, cách thực hiện và lưu ý an toàn; nếu nguồn không đủ rõ, AI phải nói rõ giới hạn.
- Chưa yêu cầu Exercise catalog nội bộ hoàn chỉnh trong phase hiện tại. Về sau có thể đưa nội dung đã review vào catalog để tái sử dụng; AI chỉ được đánh dấu nội dung là reviewed/approved khi có trạng thái review thực tế.

### 6.15 GuidancePlan và GuidanceItem

`GuidancePlan` là tập hợp các hướng dẫn sinh hoạt hỗ trợ Goal/Journey, song song với WorkoutSchedule.

```text
GuidancePlan
- guidance_plan_id
- journey_version_id
- created_at
- updated_at
```

`GuidanceItem` là một hướng dẫn cụ thể. Nó không phải Task và không yêu cầu người dùng hoàn thành hoặc xác nhận.

```text
GuidanceItem
- guidance_item_id
- guidance_plan_id
- phase_id                 // optional; Phase in the same JourneyVersion
- category                 // nutrition, hydration, sleep, recovery, mobility,
                           // lifestyle, education
- title
- content
- rationale
- applicability           // daily, workout_day, rest_day, before_session,
                           // after_session, conditional, phase_level
- cadence                  // once, every_day, selected_days, weekly, conditional
- effective_from
- effective_until
- priority                 // important, recommended, optional
- source_reference         // optional content reference
- safety_notes
- created_at
- updated_at
```

Nguyên tắc:

- Một GuidanceItem có thể có hiệu lực trong nhiều ngày; không nhân bản thành từng Task hằng ngày nếu nội dung không đổi.
- GuidanceItem có thể áp dụng toàn Lộ trình trong phạm vi JourneyVersion, theo Phase, ngày tập, ngày nghỉ hoặc một điều kiện cụ thể.
- Ngày không có WorkoutSession vẫn có thể có GuidanceItem.
- Nội dung guidance không có trạng thái `completed`.
- Không dùng wording mang tính bắt buộc như checklist trừ khi đó là yêu cầu an toàn thiết yếu và đã được chuyên môn kiểm duyệt.
- `rationale` giải thích vì sao guidance được đưa ra và mối liên hệ với Goal/context của người dùng.
- Nội dung dinh dưỡng MVP là thông tin giáo dục hoặc gợi ý tổng quát; không phải thực đơn điều trị hoặc kê đơn dinh dưỡng.

### 6.16 PlanReviewCheckpoint

Thay thế Milestone kiểu hoàn thành có thể đo tự động. `PlanReviewCheckpoint` là mốc xem lại độ phù hợp của kế hoạch, không phải cổng xác nhận thành tích.

```text
PlanReviewCheckpoint
- checkpoint_id
- journey_id
- journey_version_id       // optional; version whose suitability is being reviewed
- phase_id                 // optional; Phase belonging to journey_version_id
- title
- description
- planned_date
- review_prompt
- status                  // upcoming, due_for_review, reviewed, skipped, rescheduled
- reviewed_at
- user_feedback_ref       // optional
```

Ví dụ:

- Cuối tuần 2: xem lịch hiện tại có phù hợp với giờ làm việc không.
- Trước khi vào Phase tiếp theo: xem người dùng có muốn tăng/giảm thời lượng không.
- Cuối chương trình: mời người dùng đánh giá trải nghiệm và tự báo cáo kết quả nếu muốn.

Không tự động đánh dấu checkpoint achieved/missed khi ngày đến hạn trôi qua.

### 6.17 PlanRevision

Lưu lịch sử thay đổi kế hoạch.

```text
PlanRevision
- revision_id
- journey_id
- from_version_id          // source JourneyVersion
- to_version_id            // target/candidate JourneyVersion created by this revision
- change_type
- changed_objects
- rationale
- requested_by              // user, ai, system
- approval_status           // pending, approved, rejected, auto_applied
- approved_at
- created_at
```

Revision phải lưu được nội dung thay đổi, lý do và phần Phase/lịch/hướng dẫn bị ảnh hưởng. `to_version_id` tham chiếu snapshot candidate; khi revision được duyệt hoặc auto-applied hợp lệ, version đó trở thành active. Không được âm thầm thay đổi các buổi không liên quan.

---

## 7. Quy tắc lập kế hoạch và cập nhật Journey

### 7.1 Tạo Lộ trình (Journey)

AI cần xác định tối thiểu:

- Mục tiêu và định hướng mong muốn.
- Trình độ hoặc kinh nghiệm nếu ảnh hưởng đến lựa chọn bài tập.
- Thời gian có thể tập và thời lượng một buổi.
- Địa điểm và thiết bị sẵn có.
- Các giới hạn hoặc sở thích do người dùng tự nguyện cung cấp.
- Các thông tin cần thiết để tránh đề xuất không phù hợp.

Không hỏi lại dữ liệu đã có và còn hiệu lực trong UserContext, trừ khi cần xác nhận vì dữ liệu cũ hoặc có mâu thuẫn.

### 7.2 Workout Schedule

- Lịch phải tuân thủ availability, session duration và thiết bị.
- Lịch không được giả định người dùng có thể tập mỗi ngày.
- Cần có ngày nghỉ hoặc tải vận động phù hợp với cấu trúc chương trình.
- Không tự động tăng cường độ chỉ vì thời gian đã trôi qua.
- Nếu không đủ dữ liệu để lên lịch an toàn/khả thi, cần hỏi làm rõ hoặc tạo kế hoạch thận trọng hơn.

### 7.3 Guidance Plan

- Guidance cần liên quan rõ đến Goal, Phase, WorkoutSession hoặc context.
- Ưu tiên ít hướng dẫn nhưng có giá trị thực tế; tránh tạo nội dung dày đặc mỗi ngày.
- Có thể tạo guidance áp dụng trong nhiều ngày thay vì lặp lại bản ghi.
- Guidance không nên xung đột với thông tin đã biết về sở thích, chế độ ăn hoặc điều kiện người dùng.
- Với thông tin chưa biết, dùng wording linh hoạt và không đưa giả định thành sự thật.
- Nội dung nhạy cảm hoặc có tính chuyên môn cao cần nguồn phù hợp và giới hạn rõ ràng.

### 7.4 Lịch thay đổi theo biến số

Các biến số MVP cần hỗ trợ:

| Biến số | Hành vi mong muốn |
|---|---|
| Thiếu thời gian | Rút ngắn session, ưu tiên nội dung trọng tâm và cho biết phần nào đã được lược bỏ |
| Thiếu thiết bị | Thay bài bằng bài phù hợp với thiết bị hiện có hoặc bodyweight |
| Đổi địa điểm | Cập nhật bài tập và điều kiện thực hiện theo địa điểm mới |
| Lịch làm việc thay đổi | Đề xuất bố trí lại các session tương lai |
| Đi công tác/nghỉ lễ | Điều chỉnh hoặc tạm dời lịch trong khoảng thời gian liên quan |
| Người dùng tự báo mệt/khó chịu | Không chẩn đoán; có thể đề xuất giảm tải hoặc tạm dừng nội dung liên quan trong phạm vi an toàn |
| Đổi Goal | Xem xét tạo Goal version mới hoặc Journey mới, luôn có xác nhận |

### 7.5 Quy tắc không suy diễn trạng thái

1. Lịch tập là kế hoạch, không phải bằng chứng hoạt động thực tế.
2. Thời gian lịch đã qua không đồng nghĩa completed hoặc missed.
3. Không hiển thị completion rate, attendance rate hoặc streak từ dữ liệu lịch.
4. Không coi app-open, Today View hoặc exercise link open là bằng chứng người dùng đã tập.
5. Nếu người dùng tự nguyện xác nhận đã tập, có thể lưu thông tin như self-report và dùng trong ngữ cảnh phù hợp; không bắt buộc phải thêm workflow tracking.
6. Nếu người dùng không cập nhật gì, Lộ trình vẫn hoạt động bình thường.

### 7.6 Review Lộ trình

- Checkpoint dùng để mời người dùng xem lại kế hoạch vào thời điểm hợp lý.
- Có thể hỏi “Lịch hiện tại có còn phù hợp không?” thay vì “Bạn đã hoàn thành bao nhiêu buổi?”.
- Người dùng có thể bỏ qua review.
- Việc không phản hồi không làm giảm điểm, không đánh dấu thất bại và không tự làm đứt Goal.

---

## 8. User Context System — thu thập, lưu trữ và cá nhân hóa

### 8.1 Mục tiêu

User Context System biến những thông tin người dùng tự nguyện chia sẻ thành ngữ cảnh có cấu trúc, có nguồn và có thời hạn sử dụng để tăng chất lượng tư vấn.

Mục tiêu không phải thu thập càng nhiều dữ liệu càng tốt. Mục tiêu là thu thập **ít thông tin hơn nhưng có giá trị sử dụng cao hơn**.

### 8.2 Các kênh tiếp nhận

- Onboarding và Profile & Context.
- Hội thoại với AI Concierge.
- Prompt theo ngữ cảnh khi có nhu cầu lập kế hoạch hoặc điều chỉnh.
- Tích hợp nguồn dữ liệu bên ngoài trong tương lai, theo quyền riêng.

Người dùng không bị yêu cầu ghi nhật ký hằng ngày. Context có thể được cập nhật khi người dùng chủ động nhắc đến hoặc khi AI giải thích một thông tin sẽ giúp cá nhân hóa và hỏi xin phép lưu.

### 8.3 Contextual Data Collection

Khi cần thêm thông tin, AI nên:

1. Nêu lý do đang cần thông tin.
2. Giải thích lợi ích cụ thể đối với lịch tập hoặc lời khuyên.
3. Hỏi một câu rõ ràng, không tạo form dài nếu không cần thiết.
4. Xác nhận trước khi lưu thông tin bền vững hoặc nhạy cảm.
5. Cho phép người dùng từ chối mà không làm gián đoạn chức năng chính.

Ví dụ:

> “Bạn thường chỉ có thể tập sau 19:00. Biết giờ ăn tối thường ngày sẽ giúp tôi tránh xếp lịch quá sát bữa ăn. Bạn thường ăn tối vào khoảng thời gian nào? Tôi chỉ lưu thông tin này vào hồ sơ nếu bạn đồng ý.”

Không dùng dark patterns hoặc gây áp lực bằng hồ sơ phần trăm hoàn thiện.

### 8.4 Context extraction và confirmation

- AI có thể trích xuất candidate fact/habit từ hội thoại.
- Backend kiểm tra schema, loại dữ liệu và mức độ nhạy cảm.
- Candidate context không được ghi thành fact đã xác nhận nếu chưa có cơ chế đồng ý phù hợp.
- Với thông tin thông thường, UI có thể dùng xác nhận ngắn như “Ghi nhớ rằng bạn thường tập buổi tối?”
- Với thông tin sức khỏe/nhạy cảm, cần xác nhận rõ mục đích và quyền sử dụng.
- Nếu người dùng sửa dữ liệu, bản mới phải thay thế giá trị active nhưng vẫn bảo toàn audit/history cần thiết.

### 8.5 Context retrieval

Với tác vụ tạo nội dung cho người dùng, backend lấy `preferred_language` từ UserContext khi bắt đầu yêu cầu. Chỉ truyền mã ngôn ngữ cùng dữ liệu cần thiết cho tác vụ. Không suy luận ngôn ngữ từ tin nhắn gần nhất.

Không gửi toàn bộ UserContext vào mọi lần gọi LLM. Context Retrieval cần lựa chọn phần dữ liệu có liên quan đến tác vụ:

| Intent | Context cần truy xuất |
|---|---|
| Tạo Journey | Kinh nghiệm, thiết bị, availability, thời lượng, sở thích, giới hạn liên quan |
| Hỏi bài tập | Fitness level, thiết bị, sở thích và giới hạn liên quan đến bài tập |
| Hỏi dinh dưỡng | Sở thích/chế độ ăn do người dùng khai báo, thói quen ăn uống liên quan, context cần thiết |
| Đổi lịch | Khung giờ rảnh, công việc, location và observation còn hiệu lực |
| Điều chỉnh cường độ | Kinh nghiệm, cấu trúc lịch và các cập nhật liên quan người dùng đã chủ động chia sẻ |
| Review Journey | Feedback, observation hoặc insight liên quan và còn hiệu lực |

### 8.6 Derived Insight policy

- Phải có evidence references và observation window.
- Không biến một lần cập nhật thành một quy luật.
- Không suy luận quan hệ nhân quả từ tương quan.
- Không tạo lời khuyên y tế hoặc chẩn đoán từ pattern.
- Dữ liệu mẫu nhỏ phải được mô tả là chưa đủ để kết luận.
- Insight có thể bị người dùng đánh dấu sai, không hữu ích hoặc yêu cầu xóa.
- Theo retention policy tạm thời tại mục 18.5, không đặt auto-expiry mặc định; vẫn cần đánh giá lại insight khi evidence thay đổi hoặc dữ liệu trở nên cũ.
- Khi insight ảnh hưởng đáng kể tới kế hoạch, cần trình bày lý do và cho người dùng quyền phản hồi.

### 8.7 Nguồn dữ liệu

MVP ưu tiên:

- `user_input`: người dùng trực tiếp khai báo.
- `user_confirmed_ai_extraction`: AI trích xuất và người dùng xác nhận.

P2 có thể bổ sung:

- `platform_integration`: dữ liệu từ hệ điều hành, wearable hoặc nền tảng bên ngoài.

Nguồn dữ liệu phải được phân biệt. Không được trình bày dữ liệu self-reported như dữ liệu thiết bị đã đo, hoặc ngược lại.

---

## 9. User experience và information architecture

### 9.1 Main navigation

MVP có bốn khu vực điều hướng:

1. **Home / Today:** hôm nay nên tập gì và cần lưu ý gì.
2. **Lộ trình của tôi (My Journey):** Goal, version đang active, Phase, lịch tập, hướng dẫn, lịch sử version và các mốc review.
3. **AI Concierge:** tạo Journey, hỏi đáp, giải thích, yêu cầu thay đổi.
4. **Profile & Context:** thông tin nền, thói quen, quyền dữ liệu và cài đặt cá nhân hóa.

### 9.2 Home / Today

Mục tiêu: trả lời nhanh câu hỏi “Hôm nay tôi cần làm gì?” mà không biến màn hình thành checklist.

Thành phần:

- Thông tin ngày và Lộ trình (Journey) đang active cùng JourneyVersion hiện hành.
- WorkoutSession sắp tới hoặc trong ngày: thời gian, thời lượng, địa điểm, bài tập.
- Tên mỗi Exercise có thể mở hướng dẫn trực tiếp.
- GuidanceItem áp dụng trong ngày: dinh dưỡng, phục hồi, ngủ, mobility hoặc lưu ý khác.
- Hành động nhanh: đổi giờ, rút ngắn, thay bài, hỏi AI.
- Optional note/feedback là hành động phụ, không nổi bật hơn nội dung kế hoạch.

Nếu hôm nay là ngày nghỉ:

- Không tạo WorkoutSession giả.
- Hiển thị guidance phù hợp nếu có.
- Có thể cho biết buổi tiếp theo dự kiến diễn ra khi nào.

### 9.3 Lộ trình của tôi (My Journey)

Hiển thị:

- Goal và mô tả ý định.
- JourneyVersion đang active và thời gian hiệu lực.
- Các Phase thuộc version hiện tại và phạm vi thời gian dự kiến.
- Calendar / WorkoutSchedule thuộc version hiện tại.
- GuidancePlan theo giai đoạn hoặc ngày thuộc version hiện tại.
- PlanReviewCheckpoint liên quan.
- Lịch sử JourneyVersion và PlanRevision; cho phép xem snapshot cũ ở chế độ chỉ đọc.

Không hiển thị phần trăm hoàn thành tập luyện nếu không có nguồn dữ liệu đủ tin cậy. Có thể hiển thị “Tuần 2/4 theo kế hoạch” với nhãn rõ rằng đây là tiến độ thời gian của kế hoạch, không phải bằng chứng đã tập.

### 9.4 AI Concierge

Các khả năng chính:

- “Hôm nay tôi tập gì?”
- “Bài này thực hiện như thế nào?”
- “Tôi chỉ có 20 phút, điều chỉnh buổi tập giúp tôi.”
- “Tôi không có dumbbell, thay bài phù hợp.”
- “Tuần này tôi đi công tác, sắp xếp lại lịch.”
- “Vì sao bạn đề xuất lưu ý này?”
- “Hãy nhớ rằng tôi thường ăn tối lúc 20:00.”
- “Bạn đang lưu những thông tin gì về tôi?”

### 9.5 Profile & Context

Các nhóm hiển thị:

- Fitness profile: level, sở thích, thiết bị, availability.
- Lifestyle habits: giờ ngủ, giờ ăn, nhịp sinh hoạt do người dùng khai báo.
- Temporary context: cập nhật ngắn hạn còn hiệu lực.
- AI insights: insight đang được sử dụng, nguồn và mức độ chắc chắn.
- Privacy & permissions: mục đích sử dụng, quyền truy cập và quản lý/xóa dữ liệu.

Người dùng cần phân biệt được:

- Thông tin do mình khai báo.
- Thông tin AI trích xuất và mình đã xác nhận.
- Insight do hệ thống suy luận.

### 9.6 WorkoutSession detail

Hiển thị:

- Tên buổi tập, thời gian, thời lượng dự kiến, địa điểm.
- Mục tiêu của buổi tập.
- Danh sách Exercise có link giải thích/video.
- Sets/reps/thời lượng theo nội dung đã được chọn.
- Thiết bị và lưu ý an toàn.
- Hành động AI: đổi lịch, rút ngắn, thay bài.
- Ghi chú tự nguyện nếu người dùng muốn.

Không có nút bắt buộc “Mark complete” hoặc form tracking sau buổi tập.

### 9.7 GuidanceItem detail

Hiển thị:

- Tiêu đề và nội dung hướng dẫn.
- Phạm vi áp dụng và khoảng thời gian có hiệu lực.
- Lý do hướng dẫn được đề xuất.
- Nguồn tham khảo nếu có.
- Hành động “Hỏi AI” hoặc “Không phù hợp với tôi” để phản hồi.

Không có checkbox hoàn thành.

---

## 10. AI Agent module requirements

### 10.1 Architectural position and evolution

AI Agent là một **module riêng** trong kiến trúc phần mềm. Module sở hữu vòng đời hội thoại, xử lý yêu cầu ngôn ngữ tự nhiên, lựa chọn tool phù hợp và tổng hợp phản hồi cho người dùng. Module không sở hữu dữ liệu nghiệp vụ cốt lõi của Goal, Journey, JourneyVersion hoặc UserContext; các dữ liệu này vẫn thuộc các domain/backend services tương ứng.

**Triển khai hiện tại (MVP):**

- AI Agent được triển khai như một module/package có ranh giới rõ ràng trong backend hiện tại (modular monolith hoặc application backend hiện có).
- Chỉ là chatbot thông thường: nhận tin nhắn, giữ ngữ cảnh hội thoại cần thiết, có thể gọi một số tool cố định, sau đó trả lời người dùng.
- Tool được gọi tuần tự theo nhu cầu của một lượt hội thoại; không xây multi-agent, agent-to-agent delegation, planner/critic loop, autonomous background agent, task scheduler riêng hoặc workflow orchestration phức tạp.
- Không deploy AI Agent thành microservice/service độc lập trong giai đoạn này; không cần message broker hoặc hạ tầng phân tán riêng chỉ để phục vụ chatbot.
- AI Agent không truy cập database trực tiếp. Mọi thao tác đọc/ghi đi qua tool adapter/application APIs và các backend service sở hữu dữ liệu.

**Định hướng tương lai:**

- Có thể tách module thành AI Agent Service độc lập khi nhu cầu scale, release cadence, team ownership hoặc tích hợp nhiều client đủ rõ.
- Ngay từ hiện tại cần giữ interface ổn định giữa Agent module và các domain services: tool contract có version, input/output schema rõ, authentication/authorization theo user, timeout/error contract và idempotency cho write action.
- Việc tách service sau này không được yêu cầu thay đổi Goal/Journey domain model chỉ vì thay đổi vị trí deploy của AI Agent.
- Conversation history (nếu được lưu) chỉ phục vụ trải nghiệm hội thoại và debugging có kiểm soát; không phải nguồn dữ liệu chính thức thay cho UserContext, Goal, Journey hoặc JourneyVersion.

### 10.2 MVP chatbot capabilities

| Capability | Hành vi trong MVP |
|---|---|
| General chat | Trả lời hội thoại thông thường trong phạm vi lập kế hoạch fitness và nội dung app hỗ trợ |
| Read today plan | Đọc buổi tập và guidance áp dụng trong ngày theo timezone người dùng |
| Read active journey | Tóm tắt Goal, JourneyVersion đang active, Phase, lịch tập và GuidancePlan |
| Web research | Gọi tool tìm kiếm web cho thông tin bài tập và hướng dẫn dinh dưỡng/sinh hoạt; trình bày nguồn và giới hạn của kết quả |
| Create journey draft | Chuyển yêu cầu người dùng thành Lộ trình (Journey) và JourneyVersion draft để app hiển thị preview |
| Propose plan change | Đề xuất thay đổi một phần hoặc nhiều phần của kế hoạch; thay đổi quan trọng phải qua preview/approval |
| Explain app data | Giải thích dữ liệu kế hoạch và lý do đề xuất dựa trên thông tin được phép truy xuất |

MVP không yêu cầu AI Agent tự chủ theo dõi người dùng, tự phát sinh nhiệm vụ, tự chạy quy trình nền hoặc chủ động thay đổi Goal/Plan khi người dùng không yêu cầu.

### 10.3 Basic tool set

Tool set MVP cần nhỏ, cố định và có allowlist. Tên dưới đây là logical tool contract; implementation có thể gộp hoặc đổi tên theo convention backend miễn giữ nguyên trách nhiệm và quyền hạn.

| Tool | Mục đích | Quyền |
|---|---|---|
| `get_today_plan(timezone)` | Đọc WorkoutSession và GuidanceItem áp dụng hôm nay | Read |
| `get_active_journey_summary()` | Đọc tóm tắt Goal, Journey, JourneyVersion đang active, Phase, lịch tập và GuidancePlan | Read |
| `get_relevant_context(intent)` | Lấy context tối thiểu liên quan đến câu hỏi, đã lọc theo permission/purpose | Read |
| `save_confirmed_context(candidate, purpose)` | Lưu context sau khi người dùng xác nhận rõ ràng nội dung và mục đích lưu | Confirmed write |
| `search_web(query, purpose)` | Tìm kiếm web cho nội dung exercise hoặc guidance; trả nguồn, URL và metadata sẵn có | External read |
| `create_journey_draft(goal, constraints)` | Tạo Journey aggregate và JourneyVersion đầu tiên ở trạng thái draft để người dùng preview | Draft write |
| `propose_plan_revision(change_request)` | Tạo JourneyVersion candidate và PlanRevision tham chiếu version nguồn/đích; chưa kích hoạt khi cần user approval | Draft write |
| `approve_plan_revision(revision_id)` | Kích hoạt JourneyVersion đích sau khi có approval hợp lệ; cập nhật active_version_id và supersede version cũ | Confirmed write |

Nguyên tắc tối giản:

- Không cung cấp tool truy cập database tổng quát, arbitrary SQL, shell, code execution hoặc tool do model tự tạo.
- Không cung cấp các tool nâng cao như insight generation, multi-step autonomous planning, background monitoring hoặc bulk context harvesting trong MVP.
- Các chức năng xem/sửa/xóa Profile/Context vẫn có thể được thực hiện qua UI/API chuyên biệt; chatbot chỉ được lưu một context candidate qua `save_confirmed_context` sau khi người dùng xác nhận rõ nội dung và mục đích. Không có bulk context harvesting.
- Tool `search_web` chỉ trả kết quả và metadata nguồn; không tự động biến nội dung web thành Exercise catalog/Guidance đã được nội bộ phê duyệt.
- Tất cả tool phải kiểm tra user ownership, quyền truy cập, input schema và giới hạn truy vấn ở backend.

### 10.4 Context policy

Áp dụng cùng một chính sách ngôn ngữ cho phản hồi hội thoại, Lộ trình, giai đoạn, buổi tập, hướng dẫn, đề xuất thay đổi và insight. Mỗi nội dung được tạo lưu `content_language` (API dùng `contentLanguage`) theo ngôn ngữ lúc tạo. Khi đổi tùy chọn, giữ nguyên nội dung đã lưu và văn bản do người dùng nhập. Bản mẫu tích hợp có thể hiển thị theo ngôn ngữ mới mà không ghi đè dữ liệu gốc.

Tên trường, mã trạng thái và định danh dùng giá trị ổn định. Dữ liệu lịch dùng ngày ISO 8601, thứ trong tuần từ 1 (thứ Hai) đến 7 (Chủ nhật). Giao diện định dạng ngày, thời lượng và số lượng theo ngôn ngữ ứng dụng.

- Chỉ truy xuất context có liên quan đến intent; không gửi toàn bộ UserContext vào mọi lần gọi model.
- Tôn trọng permission và purpose tags.
- Phân biệt dữ liệu do người dùng khai báo, dữ liệu AI trích xuất đã xác nhận và insight do hệ thống suy luận.
- `valid_until`/`expires_at` có thể để trống theo chính sách retention hiện tại; tuy nhiên việc không hết hạn lưu trữ không có nghĩa thông tin luôn còn đúng ở hiện tại.
- Với context có thể thay đổi theo thời gian (availability, cân nặng, giờ ngủ, lịch làm việc), Agent phải diễn đạt theo nguồn và thời điểm cập nhật; hỏi xác nhận khi dữ liệu cũ, mâu thuẫn hoặc có ảnh hưởng đáng kể đến quyết định.
- Không tiết lộ thông tin nhạy cảm không liên quan trong câu trả lời.

### 10.5 Action and confirmation policy

**Read actions** thực hiện trực tiếp khi nằm trong quyền được cấp:

- Đọc Today Plan và JourneyVersion đang active của Lộ trình hiện hành.
- Đọc context có liên quan theo permission.
- Tìm kiếm web và giải thích kết quả có dẫn nguồn.
- Giải thích nội dung kế hoạch.

**Write actions:**

| Action | Confirmation policy |
|---|---|
| Tạo Journey và JourneyVersion đầu tiên | Không kích hoạt ngay; luôn hiển thị preview version trước khi active |
| Đổi một buổi sang thời gian người dùng chỉ định rõ | Có thể áp dụng trực tiếp nếu backend xác nhận không có xung đột và user request đủ rõ; luôn thông báo kết quả |
| Rút ngắn một buổi theo yêu cầu cụ thể | Có thể áp dụng nếu không làm thay đổi Goal hoặc các buổi khác; thông báo nội dung thay đổi |
| Thay một bài tập | Phải kiểm tra phù hợp và thông báo bài thay thế/lý do; hỏi thêm khi thiếu thông tin quan trọng |
| Điều chỉnh nhiều buổi, nhiều ngày hoặc tần suất | Preview và xác nhận |
| Thay đổi cấu trúc Lộ trình hoặc Phase | Tạo JourneyVersion draft, preview và xác nhận |
| Thay đổi Goal | Luôn xác nhận; áp dụng quy tắc Goal versioning tại mục 18 |
| Lưu ContextFact/HabitPattern bền vững | Cần xác nhận phù hợp với mức độ nhạy cảm và mục đích |
| Lưu hoặc sử dụng dữ liệu sức khỏe nhạy cảm | Chỉ theo phạm vi consent được định nghĩa; xem mục 18.6 |
| Xóa dữ liệu context | Xác nhận hành động xóa và thực hiện theo chính sách dữ liệu |

### 10.6 Execution boundary and reliability

- Chatbot gửi user message đến AI Agent module; module xác định intent và chỉ gọi tool trong allowlist.
- Tool input/output phải tuân theo schema đã định nghĩa; backend validate ownership, permission, thời gian, schedule conflicts và safety constraints.
- LLM không tự ghi database, không tạo hoặc thực thi frontend code, không tự thay đổi trạng thái nghiệp vụ.
- Tool response lỗi hoặc không đủ dữ liệu phải được phản ánh rõ; không bịa kết quả hoặc khẳng định action đã thành công khi backend chưa xác nhận.
- Mọi write action phải có idempotency hoặc cơ chế chống thực thi lặp.
- Tool call và action cần audit tối thiểu gồm actor, user, tool name, target entity, timestamp, outcome và correlation ID; không log transcript hoặc dữ liệu nhạy cảm không cần thiết.
- Nếu module được tách thành service trong tương lai, authentication, authorization, rate limit, observability và versioning phải được giữ qua service boundary.

### 10.7 Explicit non-goals for current Agent phase

- Không xây dựng multi-agent system hoặc agent tự phân công việc cho agent khác.
- Không xây dựng autonomous agent chạy nền hoặc tự theo dõi, tự nhắc, tự thay đổi kế hoạch khi không có yêu cầu/quyền phù hợp.
- Không xây dựng workflow engine tổng quát, tool marketplace hoặc khả năng model tự sinh tool.
- Không tách AI Agent thành microservice/service deploy độc lập ngay trong MVP.
- Không để AI Agent trở thành nguồn dữ liệu sự thật cho UserContext, Goal, Journey hoặc JourneyVersion.

---

## 11. Dynamic UI và content rendering

### 11.1 Thay đổi so với Dynamic Tracking UI

v0.1 định nghĩa Dynamic Tracking UI để render form nhập kết quả. Hướng này bị loại bỏ khỏi core MVP.

Thay vào đó, UI được cấu thành từ các khối nội dung và hành động có schema cố định:

- Workout session card.
- Exercise row/card có liên kết nội dung.
- Sets/reps/duration display.
- Video hoặc hình minh họa.
- Guidance card.
- Calendar item.
- Plan revision preview.
- Context confirmation card.
- Insight explanation card.

AI chỉ trả về cấu trúc dữ liệu thuộc allowlist. Không thực thi code hoặc script do model tạo.

### 11.2 Exercise content

- Trong phase hiện tại, dùng tool `search_web` để tìm nội dung hướng dẫn bài tập từ nguồn web; chưa yêu cầu xây Exercise catalog nội bộ hoàn chỉnh hoặc mua license nội dung.
- Khi trả lời, hiển thị tiêu đề/tên nguồn, URL và thời điểm truy xuất; thêm ngày xuất bản nếu nguồn cung cấp. Ưu tiên nguồn có thẩm quyền/chuyên môn phù hợp và nêu rõ khi thông tin không chắc chắn hoặc các nguồn không thống nhất.
- Kết quả tìm kiếm không mặc định là nội dung đã được review/approved nội bộ. Không tự động biến kết quả thành Exercise record chính thức nếu chưa có bước kiểm duyệt.
- Media bên ngoài chỉ được hiển thị dưới dạng link tham khảo khi xác định được link phù hợp; không tự tạo URL từ tên bài tập và không trình bày link chưa kiểm tra như nội dung chính thức.

### 11.3 Guidance content

- Trong phase hiện tại, dùng tool `search_web` làm nguồn tham khảo cho nutrition, sleep, hydration, recovery và lifestyle guidance; chưa cần xây kho nội dung nội bộ hoặc quy trình cấp phép riêng.
- GuidanceItem vẫn phải được tạo thành nội dung có cấu trúc, có category, applicability, effective period và rationale; lưu `source_reference` gồm URL/tên nguồn và thời điểm truy xuất khi guidance dựa trên web.
- Ưu tiên nguồn đáng tin cậy, phân biệt thông tin giáo dục tổng quát với lời khuyên có tính y tế/chuyên môn; không suy diễn hoặc tạo chế độ điều trị.
- Nội dung tìm kiếm web không mặc định trở thành nội dung đã được kiểm duyệt nội bộ. Nếu nguồn không đủ rõ, AI phải thể hiện giới hạn hoặc không đưa ra khuyến nghị cụ thể.
- Guidance có thể nhóm theo “Hôm nay”, “Trong tuần này”, “Trong Phase này”; không trình bày như danh sách Task cần tick.

---

## 12. Functional acceptance criteria

### 12.1 Goal creation

- [ ] Người dùng mô tả mục tiêu bằng ngôn ngữ tự nhiên.
- [ ] Hệ thống nhận diện được ý định và hỏi làm rõ khi thiếu thông tin quan trọng.
- [ ] Goal được lưu như planning intent, không tạo bộ máy auto-verify thành tích mặc định.
- [ ] Người dùng có thể sửa Goal draft trước khi tạo Journey.
- [ ] Khi Goal thay đổi đáng kể, hệ thống hiển thị tác động và yêu cầu xác nhận.

### 12.2 Journey generation

- [ ] AI tạo một Journey gắn với Goal và JourneyVersion đầu tiên ở trạng thái draft.
- [ ] JourneyVersion chứa snapshot đầy đủ gồm Phase, WorkoutSchedule và GuidancePlan.
- [ ] JourneyVersion tham chiếu chính xác GoalVersion được dùng để lập snapshot.
- [ ] Phase, WorkoutSession và GuidanceItem được gắn với đúng JourneyVersion; không tham chiếu chéo sang Phase thuộc version khác.
- [ ] Chỉ có một JourneyVersion active cho mỗi Journey; Journey.active_version_id trỏ đúng version đó.
- [ ] Người dùng có thể preview, yêu cầu sửa draft và approve trước khi version đầu tiên được active.
- [ ] Không tạo Task completion hoặc tracking schema bắt buộc.

### 12.3 Today View

- [ ] Today View xác định đúng ngày theo timezone người dùng.
- [ ] Nếu có WorkoutSession, màn hình hiển thị giờ, thời lượng, địa điểm và danh sách Exercise.
- [ ] Tên Exercise có thể mở chi tiết giải thích.
- [ ] GuidanceItem liên quan được hiển thị cùng ngày.
- [ ] Ngày nghỉ không tạo WorkoutSession giả.
- [ ] Không có nút hoặc workflow bắt buộc mark complete.

### 12.4 Guidance Plan

- [ ] GuidanceItem có category, content, applicability và effective period.
- [ ] Guidance không có completion state.
- [ ] Một guidance có hiệu lực nhiều ngày không bị nhân bản thành nhiều checklist item nếu không cần thiết.
- [ ] Người dùng có thể hỏi AI về lý do và phạm vi áp dụng.
- [ ] Nội dung dinh dưỡng/sinh hoạt nằm trong phạm vi an toàn và có nguồn khi cần.

### 12.5 Exercise Content Retrieval

- [ ] Người dùng mở được hướng dẫn bài tập từ tên Exercise trong WorkoutSession.
- [ ] Khi dùng web search, AI hiển thị nguồn/URL và thời điểm truy xuất; ngày xuất bản nếu có.
- [ ] Kết quả tìm kiếm không được gắn nhãn là nội dung đã được review nội bộ nếu chưa qua review.
- [ ] Media URL không được tự tạo; link ngoài phải được xác định là liên quan trước khi hiển thị.
- [ ] Khi nguồn không đủ rõ hoặc mâu thuẫn, AI thể hiện giới hạn thay vì khẳng định chắc chắn.

### 12.6 Schedule adaptation

- [ ] Agent có thể đọc lịch hiện tại và các ràng buộc liên quan.
- [ ] Agent có thể đề xuất đổi giờ, rút ngắn session hoặc thay bài tập.
- [ ] Backend kiểm tra conflict và constraints trước khi áp dụng.
- [ ] Thay đổi nhiều buổi hoặc nhiều ngày có preview và confirmation.
- [ ] Mọi thay đổi được lưu tạo JourneyVersion candidate mới; không sửa snapshot active tại chỗ.
- [ ] PlanRevision tham chiếu đúng from_version_id và to_version_id, lưu lý do và changed_objects.
- [ ] Khi revision được duyệt/auto-applied hợp lệ, active_version_id chuyển sang version mới và version cũ thành superseded.
- [ ] Các session không liên quan không bị âm thầm thay đổi.

### 12.7 User Context System

- [ ] Hồ sơ cho phép chọn riêng ngôn ngữ ứng dụng và ngôn ngữ AI. Cả hai mặc định là tiếng Việt và được lưu qua lần mở sau.
- [ ] Kiểm tra đủ bốn tổ hợp tiếng Việt và tiếng Anh. Đổi ngôn ngữ giao diện không làm thay đổi ngôn ngữ AI, lịch, phiên bản hay nội dung đã lưu.
- [ ] Khi không lưu được lựa chọn, giữ giá trị trước đó và thông báo lỗi bằng ngôn ngữ giao diện.

- [ ] Người dùng có thể thêm context qua Profile hoặc hội thoại.
- [ ] Candidate fact/habit được phân loại trước khi lưu.
- [ ] Thông tin được lưu có source, timestamp và validity window phù hợp.
- [ ] Người dùng có thể xem, sửa và xóa context.
- [ ] Người dùng biết thông tin nào do mình khai báo, AI trích xuất hay hệ thống suy luận.
- [ ] Context Retrieval chỉ cung cấp dữ liệu liên quan tới intent và có permission phù hợp.
- [ ] Từ chối cung cấp dữ liệu không làm gián đoạn core Journey flow.

### 12.8 Derived Insights

- [ ] Insight có evidence references và observation window.
- [ ] Hệ thống không tạo insight khi dữ liệu không đủ.
- [ ] Insight không diễn giải tương quan thành nguyên nhân.
- [ ] Người dùng có thể đánh dấu insight không đúng/không hữu ích.
- [ ] Insight được re-evaluate khi dữ liệu nguồn thay đổi hoặc trở nên cũ; không giả định auto-expiry khi `expires_at` đang null.

### 12.9 Non-inference

- [ ] Không có trạng thái completed/missed tự sinh khi session đã qua giờ.
- [ ] Không hiển thị completion rate hoặc streak từ lịch.
- [ ] Không coi việc mở app hoặc xem lịch là bằng chứng đã tập.
- [ ] Không tự động đánh dấu Goal achieved/not achieved khi không có dữ liệu được xác nhận.
- [ ] Không làm thay đổi Journey chỉ vì người dùng không phản hồi.

---

## 13. Success metrics

### 13.1 North Star Metric

**Weekly Active Planned Users (WAPU):** số người dùng trong tuần có ít nhất một Lộ trình đang active và có ít nhất một tương tác có ý nghĩa với nội dung kế hoạch, chẳng hạn xem Workout Schedule, mở WorkoutSession, xem GuidanceItem hoặc sử dụng chức năng điều chỉnh kế hoạch.

WAPU đo mức độ sử dụng giá trị lập kế hoạch của sản phẩm. Nó **không** đo lường người dùng đã thực sự tập luyện hay chưa.

### 13.2 Supporting metrics

| Metric | Định nghĩa |
|---|---|
| Goal-to-Journey Conversion | Số user tạo được Journey có JourneyVersion đầu tiên / số user bắt đầu flow tạo Goal |
| JourneyVersion Approval Rate | Số JourneyVersion draft được duyệt / số version draft được trình bày |
| Time to First Approved Lộ trình | Thời gian từ lúc bắt đầu onboarding/goal capture đến khi JourneyVersion đầu tiên được người dùng chấp nhận |
| Today View Usage | Tỷ lệ user active mở Today View |
| Exercise Explanation Opens | Số lần mở chi tiết hướng dẫn Exercise |
| Schedule Change Success | Tỷ lệ yêu cầu điều chỉnh được backend xử lý thành công |
| Plan Revision Acceptance | Tỷ lệ revision được chấp thuận / revision cần xác nhận được trình bày |
| Context Adoption | Tỷ lệ người dùng tự nguyện cung cấp ít nhất một context hữu ích |
| Context Utilization | Tỷ lệ JourneyVersion hoặc lời khuyên sử dụng context có liên quan |
| Insight Usefulness | Tỷ lệ insight được người dùng đánh giá hữu ích |
| Context Correction Rate | Tỷ lệ context/insight bị người dùng sửa hoặc đánh dấu sai |
| Week-2 Retention | Tỷ lệ người dùng quay lại trong tuần thứ hai |
| Optional Feedback Adoption | Tỷ lệ người dùng tự nguyện cung cấp feedback, không phải completion rate |

Không dùng completion rate, check-in count hoặc Goal achievement rate làm North Star hoặc chỉ số bắt buộc trong MVP.

### 13.3 Metric guardrails

- App-open hoặc plan-view không được diễn giải như bằng chứng tập luyện.
- Context Adoption không nên tối ưu bằng cách ép người dùng chia sẻ dữ liệu.
- Insight Usefulness cần tách với mức độ đồng ý; người dùng không đồng ý không có nghĩa insight sai và ngược lại.
- Schedule Change Success cần đo cả backend success lẫn việc không làm thay đổi ngoài phạm vi yêu cầu.

---

## 14. Analytics events tối thiểu

### Journey & planning

- `onboarding_started`
- `context_prompt_shown`
- `context_submission_started`
- `context_submission_confirmed`
- `goal_input_submitted`
- `goal_draft_created`
- `clarification_answered`
- `journey_draft_created`
- `journey_version_preview_opened`
- `journey_version_edited`
- `journey_version_approved`
- `journey_activated`              // initial activation
- `journey_version_activated`      // subsequent version activation

### Plan usage

- `today_view_opened`
- `workout_session_opened`
- `exercise_details_opened`
- `exercise_media_opened`
- `guidance_item_viewed`
- `plan_calendar_opened`
- `plan_review_opened`

### Agent actions

- `agent_question_submitted`
- `agent_tool_invoked`
- `agent_tool_succeeded`
- `agent_tool_failed`
- `schedule_change_requested`
- `change_proposal_created`
- `change_proposal_approved`
- `change_proposal_rejected`
- `schedule_change_applied`
- `exercise_replacement_applied`
- `plan_revision_created`
- `journey_version_created`
- `journey_version_superseded`

### Context intelligence

- `context_candidate_extracted`
- `context_fact_confirmed`
- `context_fact_updated`
- `context_data_deleted`
- `context_permission_granted`
- `context_permission_revoked`
- `insight_generated`
- `insight_viewed`
- `insight_feedback_submitted`

Analytics event không nên chứa nội dung sức khỏe nhạy cảm hoặc transcript hội thoại đầy đủ. Sử dụng event properties dạng category/ID không định danh khi có thể.

---

## 15. Safety, privacy và data governance

### 15.1 Data minimization

- Chỉ thu thập dữ liệu cần thiết cho chức năng cụ thể.
- Giải thích mục đích khi hỏi thông tin.
- Cho phép từ chối mà vẫn tiếp tục sử dụng tính năng cốt lõi.
- Không yêu cầu dữ liệu sinh trắc hằng ngày nếu không có use case rõ ràng.

### 15.2 User control

- Người dùng xem được context và insight đang được lưu.
- Người dùng phân biệt được nguồn dữ liệu.
- Người dùng sửa, xóa hoặc rút lại quyền sử dụng dữ liệu theo phạm vi hỗ trợ.
- Có chính sách export/delete và retention rõ ràng trước khi public release. Trong phase hiện tại, ContextObservation/DerivedInsight không auto-expire mặc định; người dùng vẫn phải có cách xem và yêu cầu xóa dữ liệu.

### 15.3 Sensitive and health-related data

- Thông tin liên quan sức khỏe cần được xử lý với mức bảo vệ cao hơn.
- Không suy đoán bệnh lý từ một chỉ số, thói quen hoặc câu trả lời đơn lẻ.
- Không biến lời khuyên fitness tổng quát thành chẩn đoán hoặc điều trị.
- Khi người dùng khai báo chấn thương, đau hoặc triệu chứng bất thường, Agent tránh đưa ra kết luận y tế và không đề xuất bài tập có khả năng làm nặng tình trạng; khuyến nghị tìm chuyên gia phù hợp khi cần.
- Nội dung nutrition MVP không đưa ra chế độ điều trị bệnh hoặc thay thế tư vấn chuyên môn.

### 15.4 Security and access control

- Backend xác thực quyền sở hữu UserContext, Goal, Journey và Plan trước mỗi lần đọc/ghi.
- Quyền truy cập context cần kiểm tra theo data category và purpose.
- Dữ liệu nhạy cảm không được đưa vào analytics hoặc log không cần thiết.
- Có audit trail cho thao tác thay đổi kế hoạch và quyền dữ liệu.
- Có cơ chế xử lý xóa dữ liệu qua các hệ thống lưu trữ liên quan theo chính sách retention.

### 15.5 Compliance

Trước khi phát hành tại từng thị trường, cần đánh giá nghĩa vụ pháp lý về dữ liệu cá nhân, dữ liệu sức khỏe, consent, lưu trữ, chuyển dữ liệu xuyên biên giới và quyền của chủ thể dữ liệu. PRD này không thay thế đánh giá pháp lý.

---

## 16. Technical and operational requirements

### 16.1 Backend source of truth

Backend là nguồn dữ liệu chính thức cho:

- UserContext, ContextFact, HabitPattern và ContextPermission.
- Goal và trạng thái Lộ trình.
- JourneyVersion version và trạng thái approval.
- WorkoutSchedule và WorkoutSession.
- GuidancePlan và GuidanceItem.
- PlanReviewCheckpoint.
- PlanRevision và audit history.
- Metadata nguồn tham khảo web được sử dụng trong Exercise/Guidance; nội dung web chưa review không được coi là Exercise catalog hoặc Guidance library đã được phê duyệt.

### 16.2 AI Agent module boundary

- AI Agent là module độc lập về mặt kiến trúc nhưng hiện triển khai trong backend deployment hiện tại; chưa deploy service riêng.
- Frontend giao tiếp với chatbot thông qua API hội thoại. AI Agent module xử lý message và gọi một allowlist tool cố định.
- LLM đọc dữ liệu qua tool/application APIs và Context Retrieval; không truy cập database trực tiếp.
- LLM trả lời tự do cho hội thoại và structured proposal cho các write action; backend validate schema, permissions, ownership, effective dates, schedule conflicts và safety constraints.
- Tool contract phải độc lập với storage implementation và có thể version để hỗ trợ tách Agent thành service riêng trong tương lai.
- Frontend render theo component allowlist.
- Mọi write action cần idempotency hoặc cơ chế chống thực thi trùng.
- Model không được tự tạo trạng thái completed/missed hoặc suy diễn tiến độ từ thời gian.
- Không xây multi-agent orchestration, background agent hoặc autonomous workflow trong MVP.

### 16.3 Context storage and retrieval

- Dữ liệu fact/habit/observation/insight cần lưu tách loại để có thể áp dụng retention và permission khác nhau.
- Hỗ trợ validity window và version/history. Theo quyết định tạm thời hiện tại, `ContextObservation` và `DerivedInsight` không có auto-expiry mặc định (`expires_at` có thể null); người dùng có quyền yêu cầu xóa và hệ thống vẫn phải tôn trọng retention/deletion policy khi được chốt.
- Không auto-expiry không đồng nghĩa dữ liệu luôn còn đúng: retrieval phải xem `observed_at`, `last_confirmed_at`, `valid_from`/`valid_until`, mức confidence và loại dữ liệu; dữ liệu cũ không được trình bày như hiện trạng đã xác minh.
- Context Retrieval lọc theo intent, purpose, sensitivity và permission.
- Có thể dùng semantic retrieval cho nội dung dài, nhưng dữ liệu có cấu trúc như thời gian, availability, equipment và preference cần query theo field/filter rõ ràng.
- Không dùng vector search làm nguồn sự thật duy nhất cho thông tin có cấu trúc hoặc quyền truy cập.

### 16.4 JourneyVersion versioning and timezone

- `GoalVersion` và `JourneyVersion` là snapshot có version riêng; JourneyVersion luôn tham chiếu GoalVersion được dùng khi lập snapshot.
- `Goal.current_version_id` phải trỏ tới một GoalVersion thuộc chính Goal đó; mỗi GoalVersion đã tạo là bất biến.
- Backend bảo đảm duy nhất cặp (`goal_id`, `version`) và duy nhất cặp (`journey_id`, `version`); việc chuyển current/active version phải được kiểm tra ownership và thực hiện nhất quán.
- Mọi thay đổi được lưu trên cấu trúc Lộ trình phải tạo JourneyVersion candidate mới; không ghi đè snapshot active.
- Một Journey chỉ có một JourneyVersion active tại một thời điểm; `Journey.active_version_id` là nguồn sự thật cho version đang áp dụng.
- `JourneyVersion.version` tăng tuần tự trong phạm vi một Journey; cho phép có khoảng trống do draft bị hủy. `based_on_version_id` xác định version nguồn khi tạo revision.
- Phase, WorkoutSchedule và GuidancePlan thuộc cùng một JourneyVersion; WorkoutSession và GuidanceItem chỉ được tham chiếu Phase thuộc version tương ứng.
- `PlanRevision.from_version_id` và `to_version_id` liên kết version nguồn/đích; revision lưu changed_objects, rationale, actor, approval status và timestamp. Việc chuyển active version và cập nhật trạng thái revision phải nhất quán trong một transaction.
- Khi version mới được active, version trước chuyển thành `superseded`; effective period phải không chồng lấn ngoài policy và lịch sử cũ vẫn truy vấn được ở chế độ read-only.
- WorkoutSchedule lưu timezone rõ ràng.
- Lịch hiển thị theo timezone người dùng; thay đổi timezone cần xử lý để tránh dịch sai buổi tập.
- PlanReviewCheckpoint cần ghi nhận JourneyVersion mà nội dung review hướng tới khi checkpoint gắn với một version/Phase cụ thể.

### 16.5 Content quality

- Trong phase hiện tại, Exercise và Guidance sử dụng kết quả web search làm nguồn tham khảo; lưu source name/URL và thời điểm truy xuất.
- Không gắn nhãn nội dung web là verified/approved nội bộ nếu chưa qua quy trình review.
- Khi xây curated catalog trong tương lai, mỗi nội dung cần có source, trạng thái review, ngày review và quy trình cập nhật/gỡ bỏ.
- Không phát hành hoặc trình bày link media tự tạo/chưa được xác định là phù hợp.

### 16.6 Reliability

- Plan generation có schema validation và retry strategy.
- Generation lỗi không được làm mất plan đang active.
- Revision chỉ được áp dụng sau khi backend validation thành công.
- Nếu một phần kế hoạch không hợp lệ, không áp dụng âm thầm phần còn lại trừ khi policy cho phép và UI đã thông báo.
- Các thay đổi cần có timestamp, actor và correlation ID.

---

## 17. MVP release plan

### Phase 1 — Concierge Planning Foundation

- UserContext profile cơ bản.
- ContextFact và HabitPattern với nguồn, thời điểm và xác nhận.
- AI Agent module ở dạng chatbot thông thường, với bộ tool tối thiểu và tool search web.
- Goal capture và clarification.
- Journey aggregate, JourneyVersion, Phase thuộc version.
- WorkoutSchedule và WorkoutSession.
- GuidancePlan và GuidanceItem.
- Preview và approve JourneyVersion đầu tiên; active_version_id được cập nhật đúng.
- Today View và Lộ trình của tôi cơ bản.

**Exit criteria:** người dùng mới tạo, duyệt và xem được một Journey gồm lịch tập và hướng dẫn phù hợp; không cần hoàn thành tracking để dùng app.

### Phase 2 — Exercise Content & Schedule Adaptation

- Hoàn thiện truy xuất nội dung bài tập qua web search tool; đánh giá nguồn nào cần được đưa vào catalog nội bộ sau này.
- Exercise explanation và link tham khảo có nguồn rõ ràng.
- AI chatbot trả lời Today/Schedule/Exercise Q&A bằng tool cơ bản.
- Reschedule, shorten session, replace exercise.
- JourneyVersion history, PlanRevision và approval flow.

**Exit criteria:** người dùng có thể hỏi về buổi tập và yêu cầu các thay đổi phổ biến; backend áp dụng đúng thay đổi và bảo toàn lịch sử.

### Phase 3 — User Context Intelligence

- Context capture qua hội thoại và Profile.
- ContextObservation cho cập nhật ngắn hạn.
- Context permission và quản lý/xóa context.
- Context Retrieval theo intent.
- DerivedInsight cơ bản với evidence và confidence.
- Context-aware Guidance Generation.

**Exit criteria:** thông tin người dùng tự nguyện chia sẻ được lưu đúng loại, đúng quyền và tạo ra khác biệt có thể giải thích trong kế hoạch/tư vấn.

### Phase 4 — Stabilization & Expansion

- Reminders có opt-in.
- Analytics và dashboard.
- Safety/content review workflow.
- Beta feedback, performance, reliability và privacy testing.
- Xem xét tích hợp HealthKit/Health Connect cho giai đoạn sau.

**Exit criteria:** trải nghiệm core ổn định, người dùng kiểm soát được context, agent thực hiện action có kiểm soát và không suy luận trạng thái tập luyện khi thiếu dữ liệu.

---

## 18. Open questions, temporary decisions and recommendations

Các mục dưới đây ghi nhận quyết định hiện tại và những điểm cần xác thực bằng prototype/technical spike. Các quyết định tạm thời đủ để tiếp tục implementation planning; có thể điều chỉnh sau khi có dữ liệu thực tế.

### 18.1 Platform and framework

**Decision:** sử dụng cross-platform framework cho app iOS/Android. Đưa **Tauri 2** vào danh sách ứng viên cần đánh giá, chưa chốt framework cuối cùng.

**Technical spike cần kiểm tra:**

- Build, debug, signing và release pipeline cho iOS/Android.
- Chất lượng WebView rendering, performance, accessibility và trải nghiệm input/keyboard trên mobile.
- Độ trưởng thành và mức hỗ trợ theo platform của các plugin cần thiết: notifications, deep links, file access, secure storage/biometrics và camera nếu phát sinh.
- Khả năng tích hợp native code qua Swift/Kotlin khi cần.
- Offline behavior, push notification, background execution và maintenance cost.

Tauri 2 công bố hỗ trợ build app cho iOS và Android; plugin/native integration có thể cần implementation riêng theo platform. Vì vậy cần prototype trên thiết bị thật và kiểm tra compatibility của từng plugin trước khi quyết định. Tài liệu tham khảo: [Tauri 2 overview](https://v2.tauri.app/), [Mobile development](https://v2.tauri.app/develop/), [Mobile plugin development](https://v2.tauri.app/develop/plugins/develop-mobile/).

### 18.2 Exercise content source

**Temporary decision:** trong phase hiện tại, dùng web search tool làm nguồn tìm kiếm nội dung bài tập. Chưa xây catalog nội bộ đầy đủ và chưa mua/cấp phép thư viện nội dung riêng.

Yêu cầu tối thiểu:

- AI hiển thị nguồn, URL và thời điểm truy xuất; ngày xuất bản nếu có.
- Ưu tiên nguồn chuyên môn phù hợp; không coi kết quả tìm kiếm là nội dung đã được kiểm duyệt nội bộ.
- Nếu kết quả nguồn mâu thuẫn hoặc không đủ căn cứ, nói rõ giới hạn và không khẳng định chắc chắn.
- Không tự tạo URL video/hình ảnh. Media chỉ hiển thị dưới dạng link tham khảo phù hợp.
- Chưa tự động ingest nội dung web vào Exercise catalog chính thức.

**Future decision:** khi có nhu cầu, đánh giá catalog do sản phẩm quản lý, nội dung được cấp phép hoặc mô hình hybrid.

### 18.3 Guidance content source

**Temporary decision:** trong phase hiện tại, dùng web search tool làm nguồn tham khảo cho nutrition, hydration, sleep, recovery và lifestyle guidance.

Yêu cầu tối thiểu:

- Ghi nhận `source_reference` gồm tên nguồn, URL và thời điểm truy xuất.
- Ưu tiên nguồn có thẩm quyền phù hợp với chủ đề; phân biệt thông tin giáo dục tổng quát với tư vấn y tế.
- Không tạo thực đơn điều trị, chẩn đoán hoặc khuyến nghị thay đổi thuốc.
- Nội dung tìm kiếm không mặc định trở thành guidance đã được review/approved nội bộ.
- Khi không tìm được nguồn đủ phù hợp, AI phải nói rõ thay vì bịa nguồn hoặc nội dung.

**Future decision:** xác định danh sách nguồn ưu tiên, quy trình review và phần nội dung cần license khi sản phẩm tiến gần public release.

### 18.4 Reminder autonomy

**Temporary decision:** chưa đặt giới hạn sản phẩm cố định về số lượng hoặc cadence reminder do AI đề xuất/tạo.

Điều kiện vẫn phải giữ:

- Reminder phải dựa trên cấu hình hoặc yêu cầu của người dùng; tính năng reminder cần được người dùng bật/cho phép.
- Người dùng có thể sửa giờ, tần suất, tạm dừng hoặc tắt reminder.
- Không gửi reminder ngoài quyền thông báo được cấp ở cấp OS/app.
- Không diễn giải việc người dùng không phản hồi reminder thành missed workout, thất bại hoặc Goal không đạt.

### 18.5 Context retention

**Temporary decision:** chưa áp dụng auto-expiry mặc định cho `ContextObservation` và `DerivedInsight`; `expires_at` có thể null. Dữ liệu được giữ cho đến khi người dùng yêu cầu xóa hoặc có policy retention/deletion khác được xác định.

Lưu ý về tính đúng hiện trạng:

- Retention vô thời hạn không có nghĩa mọi observation/insight là hiện trạng vĩnh viễn.
- Luôn lưu `observed_at`, `generated_at`, `observation_window`, `evidence_refs` và các validity fields liên quan.
- Khi dữ liệu có thể đã cũ, Agent phải nêu thời điểm nguồn hoặc hỏi xác nhận trước khi dùng cho quyết định quan trọng.
- Cần có chức năng xem/xóa dữ liệu và audit việc xóa ngay cả khi chưa triển khai auto-expiry.

### 18.6 Sensitive context — proposed MVP policy

**Đề xuất:** MVP áp dụng allowlist hẹp, ưu tiên không thu thập dữ liệu sức khỏe nhạy cảm. Phân thành bốn nhóm:

| Nhóm dữ liệu | Cách xử lý trong MVP |
|---|---|
| Fitness context thông thường: kinh nghiệm tập, sở thích, thiết bị, lịch rảnh, loại bài không thích, chế độ ăn/sở thích thực phẩm | Có thể lưu khi người dùng cung cấp; lưu nguồn và mục đích sử dụng rõ ràng |
| Chỉ số cơ thể phục vụ Goal: chiều cao, cân nặng, vòng bụng và số đo tương tự | Tùy chọn; chỉ lưu khi người dùng chủ động cung cấp và đồng ý rõ ràng; gắn sensitivity phù hợp (`health_related`) và giới hạn purpose vào lập kế hoạch/review Goal |
| Chẩn đoán, bệnh sử, thuốc, kết quả xét nghiệm, sức khỏe tâm thần/sinh sản và hồ sơ y tế chi tiết | Không chủ động hỏi hoặc lưu trong MVP |
| Đau, chấn thương hoặc triệu chứng người dùng tự đề cập | Có thể dùng trong ngữ cảnh hội thoại hiện tại để phản hồi an toàn; không chuyển thành hồ sơ bền vững mặc định. Chỉ lưu nếu sau này có use case, policy và consent riêng |

Nguyên tắc bổ sung:

- Không suy luận bệnh lý hoặc tình trạng sức khỏe từ số đo, thói quen hay một câu nói đơn lẻ.
- Không dùng dữ liệu sức khỏe cho mục đích khác với mục đích người dùng đã đồng ý.
- Dữ liệu `health_related` cần được bảo vệ, access-controlled và loại khỏi analytics/log không cần thiết.
- Người dùng có thể không cung cấp dữ liệu này mà vẫn sử dụng được Journey.
- Trước public release, rà soát lại danh mục dữ liệu và nghĩa vụ pháp lý áp dụng tại Việt Nam; đề xuất này là product scope mặc định, không phải kết luận pháp lý.

### 18.7 Plan adaptation policy

**Decision:** hành vi điều chỉnh phụ thuộc vào ngữ cảnh, phạm vi ảnh hưởng và mong muốn rõ ràng của người dùng.

- Mọi thay đổi được lưu vào cấu trúc Lộ trình (Phase, WorkoutSchedule, WorkoutSession, GuidancePlan hoặc GuidanceItem) đều phải tạo `JourneyVersion` candidate mới; không sửa trực tiếp snapshot đang active.
- Thay đổi cục bộ, ít ảnh hưởng (đổi giờ một buổi, rút ngắn một session, thay một exercise): nếu yêu cầu đủ rõ và backend validation thành công, hệ thống có thể tự động kích hoạt version mới mà không cần approval bổ sung. Hành động vẫn phải tạo `PlanRevision`, cập nhật `active_version_id` và thông báo kết quả.
- Thay đổi nhiều session/ngày, tần suất, tải tổng thể, Phase hoặc GuidancePlan: tạo JourneyVersion draft, hiển thị preview và chờ xác nhận.
- Thay đổi Goal: luôn xác nhận và áp dụng Goal versioning; JourneyVersion mới phải tham chiếu GoalVersion tương ứng.
- Khi có nhiều phương án hợp lý hoặc trade-off, AI hỏi người dùng hoặc trình bày phương án để lựa chọn; không tự giả định sở thích.
- Ưu tiên mong muốn người dùng nhưng không vượt qua safety constraints.
- `PlanRevision` phải ghi version nguồn/đích, lý do, actor, approval status và các đối tượng bị ảnh hưởng.

### 18.8 Goal versioning policy

Áp dụng ba trường hợp sau để tránh tạo Goal mới không cần thiết hoặc làm mất lịch sử:

| Loại thay đổi | Cách xử lý | Ví dụ |
|---|---|---|
| Thay đổi lịch/giờ/bài tập/thời lượng nhưng Goal intent không đổi | Tạo JourneyVersion mới và `PlanRevision`; không tạo GoalVersion mới | Chuyển buổi thứ Sáu sang thứ Bảy |
| Giữ nguyên bản chất Goal nhưng thay đổi target, frequency hoặc horizon | Giữ `goal_id`, tạo GoalVersion mới và JourneyVersion mới tham chiếu GoalVersion đó; ghi PlanRevision nếu có thay đổi so với version đang active | Đổi mục tiêu cân nặng hoặc chuyển horizon từ 12 lên 16 tuần |
| Đổi mục tiêu về bản chất | Tạo Goal mới; Goal trước được `superseded`/`archived` và liên kết qua `supersedes_goal_id` | Từ giảm vòng bụng sang chuẩn bị chạy 10 km |

Quy tắc implementation:

- Giữ `goal_id` ổn định cho cùng một ý định dài hạn; có `GoalVersion` hoặc snapshot history với `version`, `effective_from`, `created_at`, `change_reason` và `created_by`.
- Mỗi JourneyVersion phải tham chiếu rõ `goal_version_id` mà snapshot được lập theo.
- Khi GoalVersion thay đổi, tạo JourneyVersion draft mới để kiểm tra ảnh hưởng; không sửa ngược nội dung GoalVersion hoặc JourneyVersion lịch sử.
- `PlanRevision` ghi nhận thay đổi giữa JourneyVersion; không dùng nó thay thế lịch sử version của Goal.
- Nếu thay đổi chỉ là cập nhật số đo hiện tại do người dùng cung cấp, cập nhật ContextFact/observation; không mặc định đổi Goal target.

Schema Goal/GoalVersion ở mục 6.9 là baseline cho solution design. Không tạo Goal mới cho mọi lần người dùng cập nhật thông tin cá nhân.

### 18.9 Market, locale and release approach

**Decision:** Việt Nam first. Chưa có kế hoạch public release trong ngắn hạn; ưu tiên development, prototype và private testing.

- Ngôn ngữ giao diện (`appLanguage`) lưu trên thiết bị, hỗ trợ tiếng Việt (`vi`, mặc định) và tiếng Anh (`en`). Tài nguyên có sẵn ngoại tuyến. Thiếu bản dịch thì dùng tiếng Việt.
- Ngôn ngữ AI lưu trong UserContext. Bản mẫu hỗ trợ `vi` và `en`. Chỉ thêm lựa chọn khi bộ tạo nội dung hỗ trợ. Có thể giữ tên bài tập tiếng Anh.
- Đơn vị mặc định: metric (kg, cm, km, lít, phút); cho phép mở rộng/cấu hình sau này.
- Timezone mặc định ban đầu: `Asia/Ho_Chi_Minh`, nhưng lịch phải lưu timezone theo user/profile để không hard-code toàn hệ thống.
- Lựa chọn ngôn ngữ độc lập với múi giờ và đơn vị đo.
- Vẫn giữ các baseline privacy/security cần thiết ngay từ đầu: authentication, access control, consent, data deletion và không đưa dữ liệu nhạy cảm vào analytics không cần thiết.
- Thực hiện legal/compliance review toàn diện trước khi public release hoặc mở rộng thị trường; chưa cần biến các yêu cầu multi-market thành scope MVP.

---

## 19. Definition of MVP done

MVP đủ điều kiện beta khi một người dùng mới có thể hoàn thành các luồng sau:

1. Mô tả một mục tiêu tập luyện bằng ngôn ngữ tự nhiên.
2. Cung cấp những thông tin cần thiết để lập kế hoạch; có quyền từ chối chia sẻ các thông tin không bắt buộc.
3. Sử dụng chatbot AI Agent thông thường để hỏi đáp và gọi được bộ tool cơ bản trong allowlist; AI Agent được triển khai như module riêng trong backend hiện tại, chưa phải service độc lập.
4. Nhận một Lộ trình (Journey) gồm Goal và JourneyVersion đầu tiên chứa Phase, WorkoutSchedule và GuidancePlan.
5. Xem và xác nhận JourneyVersion trước khi kích hoạt; Journey.active_version_id trỏ đúng version được duyệt.
6. Mở Today View và biết buổi tập/lưu ý phù hợp trong ngày.
7. Mở giải thích một bài tập ngay từ tên bài trong WorkoutSession.
8. Hỏi AI về lịch hoặc yêu cầu đổi thời gian, rút ngắn buổi hoặc thay bài.
9. Xem trước và xác nhận những thay đổi có tác động lớn.
10. Tự nguyện cung cấp một thông tin context, hiểu lý do hệ thống muốn lưu và có thể xem/sửa/xóa sau đó.
11. Tiếp tục sử dụng Journey mà không cần đánh dấu hoàn thành hoặc tracking sau buổi tập.
12. Chọn độc lập ngôn ngữ giao diện và ngôn ngữ AI trong Hồ sơ, sau đó nhận nội dung mới theo ngôn ngữ đã chọn.

**Tiêu chuẩn cốt lõi:** ứng dụng phải giúp người dùng biết nên tập gì, hiểu cách tập, nhận được hướng dẫn sinh hoạt liên quan và giảm công sức quản lý kế hoạch. Giá trị không phụ thuộc vào việc người dùng cập nhật trạng thái thường xuyên.

---

## Appendix A — Example end-to-end scenario

**User input:** “Tôi muốn bắt đầu tập thể dục 3 buổi mỗi tuần trong 4 tuần. Tôi mới tập, muốn tập ở nhà, mỗi buổi khoảng 20–30 phút.”

### A1. Goal

- Type: `frequency`
- Planning intent: 3 workout sessions/week
- Planning horizon: 4 weeks
- Fitness level: beginner
- Preferred setting: at home
- Session duration: 20–30 minutes

Goal xác định định hướng lịch, không đòi hỏi người dùng check-in để xác minh đã tập đủ ba buổi.

### A2. Lộ trình (Journey)

- Journey được tạo cùng JourneyVersion đầu tiên ở trạng thái draft.
- Version đầu tiên chứa bốn Phase theo tuần hoặc các phase phù hợp với nội dung chương trình.
- WorkoutSchedule chứa ba WorkoutSession dự kiến mỗi tuần, theo lịch người dùng duyệt.
- Các ngày nghỉ không có WorkoutSession nếu không cần.
- GuidancePlan trong cùng JourneyVersion chứa hướng dẫn dinh dưỡng/sinh hoạt cơ bản có liên quan, áp dụng theo ngày hoặc giai đoạn.
- PlanReviewCheckpoint có thể gắn với version đầu tiên để mời người dùng xem lại lịch sau tuần 2.

### A3. Today View example

**Thứ Hai — Ngày tập**

- Upper Body — 18:00 — 30 phút — Tại nhà.
- Bodyweight Squat — 3 × 12.
- Incline Push-up — 3 × 10.
- Plank — 3 × 30 giây.
- Tên mỗi bài tập mở giải thích hoặc media phù hợp.
- Guidance: lưu ý bữa ăn cân bằng và thời gian phục hồi; nội dung được điều chỉnh theo context người dùng đã chia sẻ.

### A4. Schedule change

Người dùng: “Hôm nay tôi chỉ có 15 phút.”

AI:

1. Lấy session hôm nay và các giới hạn liên quan.
2. Tạo phiên bản rút ngắn, nói rõ phần nào được giữ và phần nào được lược bỏ.
3. Backend kiểm tra và áp dụng thay đổi trong phạm vi được phép.
4. Tạo JourneyVersion candidate mới và PlanRevision tham chiếu version nguồn/đích.
5. Với yêu cầu rút ngắn cụ thể, sau backend validation có thể auto-apply candidate version; cập nhật active_version_id và giữ version cũ ở trạng thái superseded.
6. Không tạo yêu cầu người dùng cập nhật kết quả sau buổi tập.

### A5. Context capture

Người dùng: “Tôi thường ăn tối lúc 20:30.”

AI: “Tôi có thể ghi nhớ giờ ăn tối thường ngày để tránh xếp lịch quá sát bữa ăn. Bạn có muốn lưu thông tin này không?”

Nếu người dùng xác nhận:

- Lưu thành HabitPattern hoặc ContextFact theo schema.
- Gắn source là `user_confirmed_ai_extraction`.
- Gắn thời điểm xác nhận và phạm vi mục đích sử dụng.
- Context Retrieval có thể dùng dữ liệu khi tạo hoặc điều chỉnh lịch.

### A6. No check-in behavior

Nếu người dùng không mở app sau buổi tập:

- Không đánh dấu session completed.
- Không đánh dấu session missed.
- Không giảm điểm hoặc làm đứt streak.
- Không tự động kết luận Goal thất bại.
- Lộ trình vẫn tiếp tục theo JourneyVersion đang active cho đến khi người dùng yêu cầu thay đổi hoặc đến một checkpoint review phù hợp.

---

## Appendix B — Entity decisions and deprecated concepts

| Concept / quyết định trước v0.4 | Trạng thái trong v0.4 | Thay thế / Ghi chú |
|---|---|---|
| `Task` | Removed from core domain | `WorkoutSession` biểu diễn buổi tập có lịch; `GuidanceItem` biểu diễn hướng dẫn không bắt buộc |
| `JourneyPlan` | Removed / replaced in v0.4 | Thay bằng `JourneyVersion`; Phase, WorkoutSchedule và GuidancePlan nằm trong cùng snapshot của Lộ trình. Không duy trì hai lớp version hóa song song |
| `TrackingEntry` | Removed from core MVP | Không yêu cầu ghi nhận kết quả sau buổi tập; self-report tự nguyện được lưu dưới context phù hợp |
| `PersonalLog` | Removed as standalone entity/feature | `ContextObservation` tiếp nhận cập nhật ngắn hạn trong User Context System |
| `Milestone` | Reframed | `PlanReviewCheckpoint` là mốc review, không phải điều kiện achievement |
| Dynamic Tracking UI | Removed from core MVP | Schema-driven content UI và action UI |
| Completion rate | Removed | Không có dữ liệu bắt buộc để tính; không thay bằng metric giả định |
| Goal achieved/not achieved auto-evaluation | Removed from default behavior | Goal là planning intent; chỉ lưu self-reported outcome hoặc outcome từ nguồn được xác nhận trong tương lai |
| Streak engine | Out of scope | `streak` có thể là planning intent nhưng không đo tự động |
| Achievement/badges | Out of scope | Không tạo gamification dựa trên hành vi chưa xác minh |

---

## Appendix C — Glossary

| Term | Definition |
|---|---|
| Goal | Mục tiêu/ý định mà người dùng muốn hướng tới |
| Journey | Lộ trình tổng thể để hỗ trợ Goal; aggregate root ổn định, có nhiều JourneyVersion |
| JourneyVersion | Snapshot đầy đủ, bất biến sau khi active, của một phiên bản Lộ trình; chứa Phase, WorkoutSchedule và GuidancePlan |
| Phase | Giai đoạn thuộc một JourneyVersion |
| JourneyPlan (deprecated) | Tên entity cũ trước v0.4; được thay thế bởi JourneyVersion |
| WorkoutSchedule | Tập hợp các buổi tập được lên lịch |
| WorkoutSession | Một buổi tập dự kiến tại thời điểm cụ thể |
| Exercise | Bài tập có nội dung hướng dẫn tái sử dụng |
| GuidancePlan | Tập hợp các hướng dẫn sinh hoạt thuộc một JourneyVersion |
| GuidanceItem | Một lưu ý/hướng dẫn không bắt buộc hoàn thành |
| UserContext | Aggregate quản lý dữ liệu ngữ cảnh của người dùng |
| ContextFact | Thông tin nền/sở thích được khai báo hoặc xác nhận |
| HabitPattern | Thói quen sinh hoạt lặp lại được người dùng chia sẻ/xác nhận |
| ContextObservation | Cập nhật ngắn hạn hoặc sự kiện do người dùng chia sẻ |
| DerivedInsight | Insight suy luận có evidence, confidence và giới hạn |
| ContextPermission | Quyền sử dụng dữ liệu theo category và purpose |
| PlanReviewCheckpoint | Mốc xem lại độ phù hợp của kế hoạch |
| PlanRevision | Bản ghi thay đổi và lịch sử kế hoạch |
| AI Agent module | Module ứng dụng xử lý hội thoại và gọi tool; hiện chạy trong backend hiện tại, có thể tách thành service riêng trong tương lai |
| GoalVersion | Snapshot bất biến của một phiên bản Goal, lưu lịch sử thay đổi target/frequency/horizon |
| WAPU | Weekly Active Planned Users; người dùng active có tương tác với nội dung kế hoạch trong tuần |

---

**End of PRD — Version 0.4**
