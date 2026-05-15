// Gọi API lấy dữ liệu
fetch('https://api-price-fuel.onrender.com/api/fuel-prices/comeco')
    .then(res => res.json())
    .then(apiResult => {
        
        // 1. Lấy và hiển thị ngày cập nhật lên thẻ <p>
        const theNgayCapNhat = document.getElementById('ngay-cap-nhat');
        theNgayCapNhat.innerText = "Cập nhật ngày: " + apiResult.meta.priceDateDisplay;

        // 2. Tìm phần thân của bảng (tbody)
        const theBodyBang = document.getElementById('bang-du-lieu');
        
        // Xóa dòng chữ "Đang tải dữ liệu..." ban đầu
        theBodyBang.innerHTML = "";

        // 3. Lặp qua danh sách dữ liệu và tạo các hàng <tr> cho bảng
        apiResult.data.forEach(sanPham => {
            const hangMoi = document.createElement('tr');
            
            // Format giá tiền có dấu chấm (vd: 28.480)
            const giaDaFormat = sanPham.price.toLocaleString('vi-VN');

            // Lắp ráp dữ liệu vào thẻ HTML
            hangMoi.innerHTML = `
                <td>${sanPham.name}</td>
                <td class="price">${giaDaFormat} ₫</td>
                <td>${sanPham.unit}</td>
            `;
            
            // Đưa hàng mới vào bảng
            theBodyBang.appendChild(hangMoi);
        });

    })
    .catch(error => {
        // Xử lý khi có lỗi xảy ra
        const theBodyBang = document.getElementById('bang-du-lieu');
        theBodyBang.innerHTML = `
            <tr>
                <td colspan="3" style="text-align: center; color: red;">
                    Lỗi khi tải dữ liệu! Vui lòng kiểm tra lại máy chủ localhost:3000.
                </td>
            </tr>
        `;
        console.error("Chi tiết lỗi:", error);
    });