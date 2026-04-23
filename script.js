<script>
        const apiKey = "AIzaSyA1ZhhNYEYrkkW4AJ_IkHPD3kyGfb9vjss"; 
        let subjects = [];

        function addSubject() {
            const name = document.getElementById('subjectName').value.trim();
            const time = document.getElementById('subjectTime').value;

            if (!name) {
                showToast("Vui lòng nhập tên môn học");
                return;
            }

            subjects.push({ id: Date.now(), name, time });
            document.getElementById('subjectName').value = "";
            renderScheduleList();
        }

        function removeSubject(id) {
            subjects = subjects.filter(s => s.id !== id);
            renderScheduleList();
        }

        function renderScheduleList() {
            const list = document.getElementById('scheduleList');
            if (subjects.length === 0) {
                list.innerHTML = '<div class="text-center py-4 text-gray-400 text-xs italic font-light">Chưa có môn học</div>';
                return;
            }

            list.innerHTML = subjects.map(s => `
                <div class="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-50 hover:border-gray-200 transition-all group">
                    <div class="overflow-hidden">
                        <h3 class="text-xs font-medium truncate">${s.name}</h3>
                        <p class="text-[10px] text-gray-400">${s.time}</p>
                    </div>
                    <button onclick="removeSubject(${s.id})" class="text-gray-300 hover:text-red-400 transition-colors ml-2">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            `).join('');
        }

        async function callGemini(userQuery) {
            const systemPrompt = `
                Bạn là một chuyên gia về Khoa học nhận thức. Bạn phân tích thời khóa biểu và trả về dữ liệu tối ưu dưới dạng JSON.
                Dựa trên các nghiên cứu:
                - Logic/Toán (Não tỉnh táo): 6h-11h sáng.
                - Xã hội/Ngôn ngữ/Đọc hiểu: 15h-18h hoặc 10h-12h.
                - Sáng tạo/Nghệ thuật (Ức chế thấp): 13h-15h.
                - Ôn tập (Memory Consolidation): 20h-22h.

                Cấu trúc JSON phản hồi:
                {
                    "score": "Mức độ tối ưu hiện tại (x/100)",
                    "analysis": "Nhận xét ngắn gọn về lịch hiện tại",
                    "tips": "Lời khuyên thêm để cải thiện năng suất",
                    "timeline": [
                        {
                            "time": "Khung giờ (vd: 06:00 - 09:00)",
                            "label": "Tên hoạt động/môn học",
                            "status": "Phù hợp / Nên đổi sang [giờ nào]",
                            "reason": "Lý do khoa học ngắn gọn"
                        }
                    ]
                }
                Luôn trả về JSON hợp lệ.
            `;

            let retries = 0;
            const maxRetries = 5;
            
            while (retries <= maxRetries) {
                try {
                    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${AIzaSyA1ZhhNYEYrkkW4AJ_IkHPD3kyGfb9vjss}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: userQuery }] }],
                            systemInstruction: { parts: [{ text: systemPrompt }] },
                            generationConfig: { responseMimeType: "application/json" }
                        })
                    });

                    if (!response.ok) throw new Error('API Error');
                    const data = await response.json();
                    return JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text);
                } catch (error) {
                    if (retries === maxRetries) throw error;
                    const delay = Math.pow(2, retries) * 1000;
                    await new Promise(res => setTimeout(res, delay));
                    retries++;
                }
            }
        }

        async function optimizeSchedule() {
            if (subjects.length === 0) {
                showToast("Hãy thêm môn học để phân tích");
                return;
            }

            const spinner = document.getElementById('spinner');
            const placeholderText = document.getElementById('placeholderText');
            const emptyState = document.getElementById('emptyState');
            const resultBox = document.getElementById('analysisResult');

            spinner.classList.remove('hidden');
            placeholderText.classList.add('hidden');
            resultBox.classList.add('hidden');

            const scheduleString = subjects.map(s => `- ${s.name}: ${s.time}`).join('\n');
            const prompt = `Đây là lịch học của tôi:\n${scheduleString}\nHãy phân tích và sắp xếp lại tối ưu.`;

            try {
                const data = await callGemini(prompt);
                
                // Render Logic
                document.getElementById('overallScore').innerText = `Độ tối ưu: ${data.score}`;
                document.getElementById('aiAnalysisText').innerHTML = `<p>${data.analysis}</p>`;
                document.getElementById('aiTipsText').innerHTML = `<p>${data.tips}</p>`;

                // Render Horizontal Timeline
                const timelineContainer = document.getElementById('timelineContent');
                timelineContainer.innerHTML = data.timeline.map((node, index) => `
                    <div class="relative flex flex-col items-center w-64">
                        <!-- Node Point -->
                        <div class="w-12 h-12 rounded-full bg-white border-2 border-black flex items-center justify-center z-10 mb-6 group cursor-help transition-transform hover:scale-110">
                            <span class="text-[10px] font-bold">${index + 1}</span>
                        </div>
                        
                        <!-- Time & Label -->
                        <div class="text-center">
                            <span class="block text-[10px] font-bold uppercase tracking-tighter text-gray-400 mb-1">${node.time}</span>
                            <h4 class="text-sm font-semibold text-black mb-2">${node.label}</h4>
                            
                            <!-- Status Badge -->
                            <div class="inline-block px-2 py-1 rounded-md mb-3 ${node.status.includes('Nên đổi') ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'} text-[9px] font-bold uppercase">
                                ${node.status}
                            </div>
                            
                            <!-- Reason Box -->
                            <p class="text-[11px] text-gray-500 font-light leading-relaxed px-2">
                                ${node.reason}
                            </p>
                        </div>
                    </div>
                `).join('');

                emptyState.classList.add('hidden');
                resultBox.classList.remove('hidden');
            } catch (error) {
                spinner.classList.add('hidden');
                placeholderText.classList.remove('hidden');
                showToast("Không thể tải dữ liệu. Vui lòng thử lại.");
            }
        }

        function showToast(message) {
            const toast = document.createElement('div');
            toast.className = 'fixed bottom-8 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] font-bold tracking-widest px-8 py-3 rounded-xl shadow-2xl z-50 fade-in uppercase';
            toast.innerText = message;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 3000);
        }
    </script>
