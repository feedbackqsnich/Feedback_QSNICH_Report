let pieChart;
let trendChart;
let buildingChart;
let serviceChart;

// ======================================
// สีประจำอาคาร
// ======================================

const BUILDING_COLORS = {
    "อาคารมหิตลาธิเบศร": "#319B55",
    "อาคารสถาบันสุขภาพเด็กแห่งชาติมหาราชินี": "#F2B92D",
    "อาคารเฉลิมพระเกียรติฯ 80 พรรษา": "#278BCB",
    "อาคารสยามบรมราชกุมารี": "#963DAA",
    "ลานจอดรถ อาคารเฉลิมพระเกียรติฯ 80 พรรษา": "#EF8422"
};

// ======================================
// ข้อมูลกราฟจากข้อมูลจริง
// ======================================

const chartData = {
    summary: {
        compliment: 0,
        suggestion: 0,
        complaint: 0
    },
    trend: [],
    buildings: [],
    services: []
};

// ======================================
// เตรียมข้อมูลสำหรับกราฟ
// ======================================

function prepareChartData(data = [], fiscalYear = "all") {

    data = Array.isArray(data) ? data : [];

    // ======================================
    // สรุปประเภทความคิดเห็น
    // ======================================

    chartData.summary = {
        compliment: data.filter(item => item.Category === "compliment").length,
        suggestion: data.filter(item => item.Category === "suggestion").length,
        complaint: data.filter(item => item.Category === "complaint").length
    };

    // ======================================
    // เตรียมข้อมูลรายเดือน (Monthly Trend)
    // FY = 12 เดือน ต.ค. - ก.ย.
    // All = ทุกเดือนต่อเนื่องตามข้อมูลจริง
    // ======================================

    const monthNames = [
        "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.",
        "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.",
        "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."
    ];

    const getMonthKey = (year, month) => `${year}-${month}`;

    const createMonthData = (year, month) => {

        const thaiYear = year + 543;

        return {
            year,
            month,
            key: getMonthKey(year, month),
            label: `${monthNames[month]} ${String(thaiYear).slice(-2)}`,
            compliment: 0,
            suggestion: 0,
            complaint: 0
        };
    };

    let months = [];

    // ======================================
    // กรณีเลือกปีงบประมาณ
    // ======================================

    if (fiscalYear !== "all") {

        const selectedFY = Number(fiscalYear);
        const startYear = selectedFY - 544;

        for (let i = 0; i < 12; i++) {

            const date = new Date(startYear, 9 + i, 1);

            months.push(
                createMonthData(
                    date.getFullYear(),
                    date.getMonth()
                )
            );
        }

    } else {

        // ======================================
        // กรณีเลือก All
        // ======================================

        const validDates = data
            .filter(item => item.Timestamp)
            .map(item => new Date(item.Timestamp))
            .filter(date => !isNaN(date.getTime()));

        if (validDates.length > 0) {

            const sortedDates = validDates.sort(
                (a, b) => a.getTime() - b.getTime()
            );

            const firstDate = sortedDates[0];
            const lastDate = sortedDates[sortedDates.length - 1];

            let currentYear = firstDate.getFullYear();
            let currentMonth = firstDate.getMonth();

            const endYear = lastDate.getFullYear();
            const endMonth = lastDate.getMonth();

            while (
                currentYear < endYear ||
                (currentYear === endYear && currentMonth <= endMonth)
            ) {

                months.push(
                    createMonthData(currentYear, currentMonth)
                );

                currentMonth++;

                if (currentMonth > 11) {
                    currentMonth = 0;
                    currentYear++;
                }
            }
        }
    }

    // ======================================
    // นับความคิดเห็นแยกตามเดือนและประเภท
    // ======================================

    data.forEach(item => {

        if (!item.Timestamp) return;

        const date = new Date(item.Timestamp);

        if (isNaN(date.getTime())) return;

        const key = getMonthKey(
            date.getFullYear(),
            date.getMonth()
        );

        const monthData = months.find(
            month => month.key === key
        );

        if (!monthData) return;

        if (item.Category === "compliment") {
            monthData.compliment++;

        } else if (item.Category === "suggestion") {
            monthData.suggestion++;

        } else if (item.Category === "complaint") {
            monthData.complaint++;
        }
    });

    // ======================================
    // ส่งข้อมูลให้กราฟแนวโน้ม
    // ======================================

    chartData.trend = months.map(item => ({

        month: `${[
            "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน",
            "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม",
            "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
        ][item.month]} ${item.year + 543}`,

        short: item.label,

        compliment: item.compliment,
        suggestion: item.suggestion,
        complaint: item.complaint,

        value:
            item.compliment +
            item.suggestion +
            item.complaint

    }));

    // ======================================
    // เตรียมข้อมูลรายอาคาร
    // 5 อาคารหลัก + อื่น ๆ
    // ======================================

    const mainBuildings = Object.keys(BUILDING_COLORS);

    const buildingCounts = {};

    mainBuildings.forEach(building => {
        buildingCounts[building] = 0;
    });

    data.forEach(item => {

        const building = (item.Building || "").trim();

        if (mainBuildings.includes(building)) {

            buildingCounts[building]++;

        } else {

            buildingCounts["อื่นๆ"] =
                (buildingCounts["อื่นๆ"] || 0) + 1;

        }
    });

    // เรียงตามจำนวนความคิดเห็น
    chartData.buildings = mainBuildings
        .map(name => ({
            name,
            value: buildingCounts[name]
        }))
        .sort((a, b) => b.value - a.value);

    // เพิ่มหมวดอื่น ๆ เมื่อมีข้อมูล
    if (buildingCounts["อื่นๆ"]) {

        chartData.buildings.push({
            name: "อื่นๆ",
            value: buildingCounts["อื่นๆ"]
        });
    }

    // ======================================
    // เตรียมข้อมูลรายหน่วยงาน / จุดบริการ
    // ======================================

    const serviceCounts = {};

    data.forEach(item => {

        const department = item.Department || "ไม่ระบุหน่วยงาน";
        const building = item.Building || "ไม่ระบุอาคาร";
        const floor = item.Floor || "ไม่ระบุชั้น";

        const key = `${department}|||${building}|||${floor}`;

        if (!serviceCounts[key]) {

            serviceCounts[key] = {
                name: department,
                value: 0,
                building: building,
                buildingShort: building,
                floor: floor
            };
        }

        serviceCounts[key].value++;
    });

    chartData.services = Object.values(serviceCounts)
        .sort((a, b) => b.value - a.value)
        .slice(0, 5);

    return chartData;
}

// ======================================
// จำนวนความคิดเห็นทั้งหมด
// ======================================

const totalComments = () =>
    chartData.summary.compliment +
    chartData.summary.suggestion +
    chartData.summary.complaint;

// ======================================
// PIE CHART
// ======================================

function createPieChart() {

    const canvas = document.getElementById("pieChart");

    if (!canvas) return;

    if (pieChart) {
        pieChart.destroy();
    }

    const centerValue = document.getElementById("pieCenterValue");

    if (centerValue) {
        centerValue.textContent = totalComments().toLocaleString("th-TH");
    }

    pieChart = new Chart(canvas, {

        type: "doughnut",

        data: {

            labels: [
                "คำชม",
                "ข้อเสนอแนะ",
                "ข้อร้องเรียน"
            ],

            datasets: [{

                data: [
                    chartData.summary.compliment,
                    chartData.summary.suggestion,
                    chartData.summary.complaint
                ],

                backgroundColor: [
                    "#269B4B",
                    "#F2A000",
                    "#EA4655"
                ],

                borderWidth: 2,
                borderColor: "#FFFFFF",
                hoverBorderWidth: 2,
                hoverOffset: 6

            }]

        },

        options: {

            responsive: true,
            maintainAspectRatio: true,
            cutout: "60%",

            layout: {
                padding: 14
            },

            animation: {
                animateRotate: true,
                duration: 1200
            },

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {

                    backgroundColor: "rgba(38,50,56,1)",
                    borderWidth: 0,
                    cornerRadius: 14,
                    padding: 16,
                    displayColors: true,
                    boxPadding: 6,
                    titleColor: "#FFF",
                    bodyColor: "#FFF",

                    titleFont: {
                        family: "Prompt",
                        size: 16,
                        weight: "600"
                    },

                    bodyFont: {
                        family: "Prompt",
                        size: 16,
                        weight: "500"
                    },

                    callbacks: {

                        label(context) {

                            const value = context.raw;

                            const total = context.dataset.data.reduce(
                                (a, b) => a + b,
                                0
                            );

                            const percent = total > 0
                                ? ((value / total) * 100).toFixed(1)
                                : "0.0";

                            return `${value} เรื่อง (${percent}%)`;
                        }

                    }

                }

            }

        }

    });

}

// ======================================
// TREND CUSTOM TOOLTIP
// ======================================

function createTrendExternalTooltip(context) {

    const { chart, tooltip } = context;
    const canvas = chart.canvas;

    let tooltipEl = document.querySelector(
        ".trend-custom-tooltip"
    );

    // ======================================
    // สร้าง CSS เพียงครั้งเดียว
    // ======================================

    if (!document.getElementById("trend-tooltip-style")) {

        const style = document.createElement("style");
        style.id = "trend-tooltip-style";

        style.textContent = `

            .trend-custom-tooltip {
                position: fixed;
                z-index: 99999;
                min-width: 190px;
                max-width: 240px;
                padding: 12px;
                background: #FFFFFF;
                border: 1px solid #DCEAF5;
                border-radius: 14px;
                box-shadow: 0 8px 24px rgba(38,59,80,0.12);
                pointer-events: none;
                opacity: 0;
                font-family: 'Sarabun', sans-serif;
                box-sizing: border-box;

                transition:
                    opacity 200ms ease,
                    left 400ms cubic-bezier(0.25, 0.1, 0.25, 1),
                    top 400ms cubic-bezier(0.25, 0.1, 0.25, 1);

                will-change: left, top, opacity;
            }

            .trend-custom-tooltip.is-visible {
                opacity: 1;
            }

            .trend-tooltip-title {
                color: #263B50;
                font-size: 16px;
                font-weight: 700;
                line-height: 1.45;
                margin-bottom: 10px;
                padding: 0 2px 8px;
                border-bottom: 1px solid #EAF0F6;
            }

            .trend-tooltip-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                padding: 7px 10px;
                margin-top: 6px;
                border-radius: 8px;
                font-size: 14px;
                font-weight: 600;
                white-space: nowrap;
            }

            .trend-tooltip-row.compliment {
                color: #269B4B;
                background: #DDF2E3;
            }

            .trend-tooltip-row.suggestion {
                color: #B87900;
                background: #FFF0CC;
            }

            .trend-tooltip-row.complaint {
                color: #D94350;
                background: #FCE1E5;
            }

            .trend-tooltip-row.animate {
                animation: trendRowFade 280ms ease both;
            }

            .trend-tooltip-row.animate:nth-child(2) {
                animation-delay: 30ms;
            }

            .trend-tooltip-row.animate:nth-child(3) {
                animation-delay: 60ms;
            }

            .trend-tooltip-row.animate:nth-child(4) {
                animation-delay: 90ms;
            }

            @keyframes trendRowFade {
                from {
                    opacity: 0;
                    transform: translateY(5px);
                }

                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }

        `;

        document.head.appendChild(style);
    }

    // ======================================
    // สร้าง Tooltip HTML
    // ======================================

    if (!tooltipEl) {

        tooltipEl = document.createElement("div");
        tooltipEl.className = "trend-custom-tooltip";

        tooltipEl.innerHTML = `

            <div class="trend-tooltip-title"></div>

            <div class="trend-tooltip-row compliment">
                <span>คำชม</span>
                <strong class="tooltip-value"></strong>
            </div>

            <div class="trend-tooltip-row suggestion">
                <span>ข้อเสนอแนะ</span>
                <strong class="tooltip-value"></strong>
            </div>

            <div class="trend-tooltip-row complaint">
                <span>ข้อร้องเรียน</span>
                <strong class="tooltip-value"></strong>
            </div>

        `;

        document.body.appendChild(tooltipEl);
    }

    // ======================================
    // ซ่อน Tooltip
    // ======================================

    if (!tooltip || tooltip.opacity === 0) {

        tooltipEl.classList.remove("is-visible");

        return;
    }

    const dataIndex = tooltip.dataPoints?.[0]?.dataIndex;

    if (dataIndex === undefined) return;

    // ======================================
    // อัปเดตชื่อเดือน
    // ======================================

    tooltipEl.querySelector(
        ".trend-tooltip-title"
    ).textContent =
        chartData.trend[dataIndex]?.month || "";

    // ======================================
    // อัปเดตจำนวนแต่ละประเภท
    // ======================================

    const values = [
        chart.data.datasets[0]?.data[dataIndex] ?? 0,
        chart.data.datasets[1]?.data[dataIndex] ?? 0,
        chart.data.datasets[2]?.data[dataIndex] ?? 0
    ];

    const valueElements = tooltipEl.querySelectorAll(
        ".tooltip-value"
    );

    valueElements.forEach((element, index) => {

        element.textContent =
            `${Number(values[index]).toLocaleString("th-TH")} รายการ`;

    });

    // ======================================
    // คำนวณตำแหน่งบนหน้าจอ
    // ======================================

    const rect = canvas.getBoundingClientRect();

    const scaleX = rect.width / chart.width;
    const scaleY = rect.height / chart.height;

    let left = rect.left + tooltip.caretX * scaleX;
    let top = rect.top + tooltip.caretY * scaleY;

    const tooltipWidth = tooltipEl.offsetWidth;
    const tooltipHeight = tooltipEl.offsetHeight;

    const halfWidth = tooltipWidth / 2;

    left = Math.max(
        halfWidth + 8,
        Math.min(
            left,
            window.innerWidth - halfWidth - 8
        )
    );

    const showBelow = top - tooltipHeight - 12 < 8;

    tooltipEl.style.left = `${left}px`;
    tooltipEl.style.top = `${top}px`;

    tooltipEl.style.transform = showBelow
        ? "translate(-50%, 12px)"
        : "translate(-50%, calc(-100% - 12px))";

    // ======================================
    // Animation
    // ======================================

    const isAlreadyVisible =
        tooltipEl.classList.contains("is-visible");

    if (!isAlreadyVisible) {

        tooltipEl.querySelectorAll(
            ".trend-tooltip-row"
        ).forEach(row => {

            row.classList.remove("animate");

            void row.offsetWidth;

            row.classList.add("animate");

        });

    }

    tooltipEl.classList.add("is-visible");

}

// ======================================
// TREND CHART
// ======================================

function createTrendChart() {

    const canvas = document.getElementById("trendChart");

    if (!canvas) return;

    if (trendChart) {
        trendChart.destroy();
    }

    const ctx = canvas.getContext("2d");

    const trendData = chartData.trend;
    const totalMonths = trendData.length;

    // ลดความถี่ของชื่อเดือนเมื่อข้อมูลมีหลายปี
    let labelInterval = 1;

    if (totalMonths > 24) {
        labelInterval = 3;
    } else if (totalMonths > 12) {
        labelInterval = 2;
    }

    trendChart = new Chart(ctx, {

        type: "line",

        data: {

            labels: trendData.map(item => item.short),

            datasets: [

                // คำชม
                {
                    label: "คำชม",
                    data: trendData.map(item => item.compliment),

                    borderColor: "#269B4B",
                    backgroundColor: "rgba(38,155,75,0.12)",

                    tension: 0.35,
                    borderWidth: 3,

                    pointRadius: totalMonths > 24 ? 2 : 4,
                    pointHoverRadius: 7,

                    pointBackgroundColor: "#FFFFFF",
                    pointBorderColor: "#269B4B",
                    pointBorderWidth: 2,

                    fill: false
                },

                // ข้อเสนอแนะ
                {
                    label: "ข้อเสนอแนะ",
                    data: trendData.map(item => item.suggestion),

                    borderColor: "#F2A000",
                    backgroundColor: "rgba(242,160,0,0.12)",

                    tension: 0.35,
                    borderWidth: 3,

                    pointRadius: totalMonths > 24 ? 2 : 4,
                    pointHoverRadius: 7,

                    pointBackgroundColor: "#FFFFFF",
                    pointBorderColor: "#F2A000",
                    pointBorderWidth: 2,

                    fill: false
                },

                // ข้อร้องเรียน
                {
                    label: "ข้อร้องเรียน",
                    data: trendData.map(item => item.complaint),

                    borderColor: "#EA4655",
                    backgroundColor: "rgba(234,70,85,0.12)",

                    tension: 0.35,
                    borderWidth: 3,

                    pointRadius: totalMonths > 24 ? 2 : 4,
                    pointHoverRadius: 7,

                    pointBackgroundColor: "#FFFFFF",
                    pointBorderColor: "#EA4655",
                    pointBorderWidth: 2,

                    fill: false
                }

            ]

        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            layout: {
                padding: {
                    top: 0
                }
            },

            interaction: {
                mode: "index",
                intersect: false
            },

            animation: {
                duration: 800,
                easing: "easeOutQuart"
            },

            plugins: {

                legend: {
                    display: false,
                    position: "top",

                    labels: {
                        color: "#263B50",
                        padding: 20,

                        font: {
                            family: "Sarabun",
                            size: 15,
                            weight: "500"
                        },

                        usePointStyle: true,
                        pointStyle: "circle",
                        boxWidth: 10,
                        boxHeight: 10,

                        generateLabels(chart) {

                            const labels =
                                Chart.defaults.plugins.legend.labels.generateLabels(chart);

                            labels.forEach(label => {
                                label.pointStyle = "circle";
                                label.fillStyle = label.strokeStyle;
                                label.lineWidth = 0;
                            });

                            return labels;
                        }
                    }
                },

                // Custom Tooltip
                tooltip: {
                    enabled: false,
                    external: createTrendExternalTooltip,
                    mode: "index",
                    intersect: false
                }

            },

            // แกนกราฟ
            scales: {

                x: {

                    grid: {
                        display: false
                    },

                    ticks: {

                        color: "#000000",

                        font: {
                            family: "Sarabun",
                            size: 14
                        },

                        autoSkip: false,

                        callback(value, index) {

                            if (index % labelInterval !== 0) {
                                return "";
                            }

                            return this.getLabelForValue(value);
                        }

                    },

                    border: {
                        display: false
                    }

                },

                y: {

                    beginAtZero: true,

                    ticks: {

                        precision: 0,

                        color: "#000000",

                        font: {
                            family: "Sarabun",
                            size: 14
                        }

                    },

                    grid: {
                        color: "#E5EEF6"
                    },

                    border: {
                        display: false
                    }

                }

            }

        }

    });

}

// ======================================
// BUILDING CHART
// ======================================

function createBuildingChart() {

    const canvas = document.getElementById("buildingChart");

    if (!canvas) return;

    if (buildingChart) {
        buildingChart.destroy();
    }

    const buildings = chartData.buildings || [];

    const total = buildings.reduce(
        (sum, item) => sum + Number(item.value || 0), 0
    );

    // ======================================
    // สีประจำอาคาร
    // ======================================

    const buildingColors = {
        ...BUILDING_COLORS,
        "อื่นๆ": "#9EADB5"
    };

    // ======================================
    // ชื่อย่อสำหรับแสดงใน Legend
    // ======================================

    const buildingShortNames = {
        "อาคารสยามบรมราชกุมารี": "สยามฯ",
        "อาคารมหิตลาธิเบศร": "มหิตลาฯ",
        "อาคารสถาบันสุขภาพเด็กแห่งชาติมหาราชินี": "สถาบันสุขภาพเด็กฯ",
        "อาคารเฉลิมพระเกียรติฯ 80 พรรษา": "เฉลิมฯ 80 พรรษา",
        "ลานจอดรถ อาคารเฉลิมพระเกียรติฯ 80 พรรษา": "ลานจอดรถ อาคารเฉลิมฯ",
        "อื่นๆ": "อื่น ๆ"
    };

    const colors = buildings.map(item =>
        buildingColors[item.name] || "#9EADB5"
    );

    // ======================================
    // จัดโครงสร้าง Donut + Legend
    // ======================================

    const chartWrapper =
        canvas.closest(".chart-wrapper") || canvas.parentElement;

    if (!chartWrapper) return;

    chartWrapper.style.position = "relative";

    let layout = chartWrapper.closest(".building-chart-layout");

    if (!layout) {

        layout = document.createElement("div");
        layout.className = "building-chart-layout";

        chartWrapper.parentNode.insertBefore(
            layout,
            chartWrapper
        );

        layout.appendChild(chartWrapper);
    }

    // ======================================
    // Building Donut Center
    // ======================================

    let center = chartWrapper.querySelector(
        ".building-pie-center"
    );

    if (!center) {

        center = document.createElement("div");
        center.className = "building-pie-center";

        center.innerHTML = `
            <span class="building-pie-center-label">
                ความคิดเห็นทั้งหมด
            </span>

            <strong class="building-pie-center-value"></strong>

            <span class="building-pie-center-unit">
                รายการ
            </span>
        `;

        chartWrapper.appendChild(center);
    }

    center.querySelector(
        ".building-pie-center-value"
    ).textContent = total.toLocaleString("th-TH");

    // ======================================
    // Building Legend - Vertical List
    // ======================================

    let legend = layout.querySelector(".building-legend");

    if (!legend) {

        legend = document.createElement("div");
        legend.className = "building-legend";

        layout.appendChild(legend);
    }

    legend.replaceChildren();

    buildings.forEach((item, index) => {

        const legendItem = document.createElement("div");
        legendItem.className = "building-legend-item";

        // หมายเลขอาคาร
        const number = document.createElement("span");
        number.className = "building-legend-number";

        number.textContent = String(index + 1).padStart(2, "0");
        number.style.backgroundColor = colors[index];

        // ชื่อย่ออาคาร
        const name = document.createElement("span");
        name.className = "building-legend-name";

        name.textContent =
            buildingShortNames[item.name] || item.name;

        name.title = item.name;

        // จำนวนความคิดเห็น
        const value = document.createElement("strong");
        value.className = "building-legend-value";

        value.textContent = Number(
            item.value || 0
        ).toLocaleString("th-TH");

        legendItem.append(number, name, value);

        legend.appendChild(legendItem);
    });

    // ======================================
    // Building Custom Tooltip
    // รูปแบบเดียวกับ Trend Chart
    // ======================================

    function createBuildingExternalTooltip(context) {

        const { chart, tooltip } = context;

        const canvas = chart.canvas;

        let tooltipEl = document.querySelector(
            ".building-custom-tooltip"
        );

        // เพิ่ม CSS Animation เฉพาะครั้งแรก
        if (!document.getElementById("building-tooltip-style")) {

            const style = document.createElement("style");

            style.id = "building-tooltip-style";

            style.textContent = `
                .building-tooltip-row {
                    animation: buildingTooltipFade 0.25s ease both;
                }

                @keyframes buildingTooltipFade {
                    from {
                        opacity: 0;
                        transform: translateY(5px);
                    }

                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
            `;

            document.head.appendChild(style);
        }

        // สร้าง Tooltip เพียงครั้งเดียว
        if (!tooltipEl) {

            tooltipEl = document.createElement("div");

            tooltipEl.className = "building-custom-tooltip";

            tooltipEl.innerHTML = `
                <div class="building-tooltip-title"></div>

                <div class="building-tooltip-row">

                    <div class="building-tooltip-info">
                        <span class="building-tooltip-dot"></span>
                        <span>ความคิดเห็น</span>
                    </div>

                    <span class="building-tooltip-value"></span>

                </div>
            `;

            document.body.appendChild(tooltipEl);
        }

        // ซ่อน Tooltip
        if (!tooltip || tooltip.opacity === 0) {

            tooltipEl.classList.remove("is-visible");

            return;
        }

        const point = tooltip.dataPoints?.[0];

        if (!point) return;

        const index = point.dataIndex;

        const item = chartData.buildings[index];

        if (!item) return;

        // คำนวณจำนวนและเปอร์เซ็นต์
        const value = Number(item.value || 0);

        const sum = chart.data.datasets[0].data.reduce(
            (acc, current) => acc + Number(current || 0),
            0
        );

        const percent = sum > 0
            ? ((value / sum) * 100).toFixed(1)
            : "0.0";

        // ชื่ออาคารสำหรับแสดงใน Tooltip
        const tooltipBuildingName = item.name
            .replace(" 80 พรรษา", "")
            .replace(
                "ลานจอดรถ อาคาร",
                "ลานจอดรถ\nอาคาร"
            )
            .replace(/^อื่นๆ$/, "อื่น ๆ");

        tooltipEl.querySelector(
            ".building-tooltip-title"
        ).textContent = tooltipBuildingName;

        // สีประจำอาคาร
        tooltipEl.querySelector(
            ".building-tooltip-dot"
        ).style.backgroundColor = colors[index];

        // จำนวนและเปอร์เซ็นต์
        tooltipEl.querySelector(
            ".building-tooltip-value"
        ).textContent =
            `${value.toLocaleString("th-TH")} รายการ (${percent}%)`;

        // ======================================
        // คำนวณตำแหน่ง Tooltip
        // ======================================

        const rect = canvas.getBoundingClientRect();

        const scaleX = rect.width / chart.width;
        const scaleY = rect.height / chart.height;

        let left = rect.left + tooltip.caretX * scaleX;
        let top = rect.top + tooltip.caretY * scaleY;

        const tooltipWidth = tooltipEl.offsetWidth;
        const tooltipHeight = tooltipEl.offsetHeight;

        const halfWidth = tooltipWidth / 2;

        // ป้องกันกล่องล้นขอบหน้าจอ
        left = Math.max(
            halfWidth + 8,
            Math.min(
                left,
                window.innerWidth - halfWidth - 8
            )
        );

        const showBelow = top - tooltipHeight - 12 < 8;

        tooltipEl.style.left = `${left}px`;
        tooltipEl.style.top = `${top}px`;

        tooltipEl.style.transform = showBelow
            ? "translate(-50%, 12px)"
            : "translate(-50%, calc(-100% - 12px))";

        // แสดง Tooltip
        tooltipEl.classList.add("is-visible");
    }

    // ======================================
    // Create Building Doughnut Chart
    // ======================================

    buildingChart = new Chart(canvas, {

        type: "doughnut",

        data: {

            labels: buildings.map(item => item.name),

            datasets: [{

                data: buildings.map(item =>
                    Number(item.value || 0)
                ),

                backgroundColor: colors,

                borderColor: "#FFFFFF",

                borderWidth: 3,

                hoverBorderWidth: 3,

                hoverOffset: 8,

                spacing: 2,

                borderRadius: 5

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            cutout: "68%",

            layout: {
                padding: 8
            },

            animation: {

                animateRotate: true,

                animateScale: true,

                duration: 1200,

                easing: "easeOutQuart"

            },

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {

                    enabled: false,

                    external: createBuildingExternalTooltip

                }

            }

        }

    });

}

// ======================================
// SERVICE CHART
// ======================================

function createServiceChart() {

    const canvas = document.getElementById("serviceChart");

    if (!canvas) return;

    if (serviceChart) {
        serviceChart.destroy();
    }

    serviceChart = new Chart(canvas, {

        type: "bar",

        data: {

            labels: chartData.services.map(item => item.name),

            datasets: [{

                data: chartData.services.map(item => item.value),

                backgroundColor: chartData.services.map(
                    item => BUILDING_COLORS[item.building] || "#9EADB5"
                ),

                borderRadius: 10,

                borderSkipped: false,

                barThickness: 32

            }]

        },

        options: {

            indexAxis: "y",

            responsive: true,

            maintainAspectRatio: false,

            animation: {
                duration: 1200,
                easing: "easeOutQuart"
            },

            plugins: {

                legend: {
                    display: false
                },

                tooltip: {

                    backgroundColor: "rgba(38,59,80,0.95)",

                    borderWidth: 0,

                    cornerRadius: 14,

                    padding: 16,

                    displayColors: false,

                    titleColor: "#FFFFFF",

                    bodyColor: "#FFFFFF",

                    titleFont: {
                        family: "Sarabun",
                        size: 16,
                        weight: "600"
                    },

                    bodyFont: {
                        family: "Sarabun",
                        size: 16,
                        weight: "500"
                    },

                    callbacks: {

                        title(context) {

                            const item = chartData.services[context[0].dataIndex];

                            return `${item.name}`;
                        },

                        label(context) {

                            const item = chartData.services[context.dataIndex];

                            // ลานจอดรถ ไม่ต้องแสดงชั้นและอาคารซ้ำ
                            if (item.building.includes("ลานจอดรถ")) {
                                return `${item.value} ความคิดเห็น`;
                            }

                            return [
                                `ชั้น ${item.floor} ${item.buildingShort}`,
                                `${item.value} ความคิดเห็น`
                            ];
                        }

                    }

                }

            },

            scales: {

                x: {

                    beginAtZero: true,

                    grid: {
                        color: "#E5EEF6"
                    },

                    ticks: {
                        stepSize: 5,
                        precision: 0,
                        color: "#000000",

                        font: {
                            family: "Sarabun",
                            size: 15,
                            weight: "500"
                        }
                    },

                    border: {
                        display: false
                    }

                },

                y: {

                    grid: {
                        display: false
                    },

                    ticks: {

                        color: "#263B50",

                        padding: 10,

                        font: {
                            family: "Sarabun",
                            size: 15,
                            weight: "500"
                        }

                    },

                    border: {
                        display: false
                    }

                }

            }

        }

    });

}

// ======================================
// INITIALIZE CHARTS
// ======================================

function initCharts() {

    createPieChart();

    createTrendChart();

    createBuildingChart();

    createServiceChart();

}