"""
使用 Playwright 测试 Agent Teams Monitor 前端
"""
from playwright.sync_api import sync_playwright
import os

def test_frontend():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # 收集控制台日志
        console_logs = []
        page.on('console', lambda msg: console_logs.append(f"[{msg.type}] {msg.text}"))

        # 收集错误
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))

        print("正在访问 http://localhost:5173...")
        page.goto('http://localhost:5173')

        # 等待页面加载完成
        page.wait_for_load_state('networkidle')

        # 截图
        screenshot_path = '/tmp/agent-teams-monitor.png'
        page.screenshot(path=screenshot_path, full_page=True)
        print(f"截图已保存: {screenshot_path}")

        # 获取页面内容
        content = page.content()
        print(f"\n页面标题: {page.title()}")
        print(f"页面内容长度: {len(content)} 字符")

        # 检查是否有错误
        if errors:
            print("\n=== 页面错误 ===")
            for err in errors:
                print(f"  - {err}")

        # 打印控制台日志
        if console_logs:
            print("\n=== 控制台日志 ===")
            for log in console_logs[-20:]:  # 最近20条
                print(f"  {log}")

        # 检查关键元素
        print("\n=== 页面元素检查 ===")

        # 检查侧边栏
        sidebar = page.locator('nav').first
        if sidebar.is_visible():
            print("✓ 侧边栏可见")
        else:
            print("✗ 侧边栏不可见")

        # 检查主内容区
        main = page.locator('main').first
        if main.is_visible():
            print("✓ 主内容区可见")
        else:
            print("✗ 主内容区不可见")

        # 检查导航链接
        nav_links = page.locator('a').all()
        print(f"导航链接数量: {len(nav_links)}")

        # 检查 WebSocket 连接状态
        ws_status = page.locator('text=已连接').first
        if ws_status.is_visible():
            print("✓ WebSocket 已连接")
        else:
            ws_status_disconnected = page.locator('text=断开').first
            if ws_status_disconnected.is_visible():
                print("✗ WebSocket 断开")
            else:
                print("? WebSocket 状态未知")

        browser.close()
        print("\n测试完成!")

if __name__ == '__main__':
    test_frontend()
