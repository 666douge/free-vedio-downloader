#!/usr/bin/env python3
"""
万能视频下载器 - 启动脚本
同时启动后端和前端服务
"""
import subprocess
import sys
import os
import time
import signal

def get_script_path():
    return os.path.dirname(os.path.abspath(__file__))

def install_backend_deps():
    """安装后端依赖"""
    backend_dir = os.path.join(get_script_path(), 'backend')
    print("正在安装后端依赖...")
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-r', 'requirements.txt'], 
                   cwd=backend_dir, check=True)

def install_frontend_deps():
    """安装前端依赖"""
    frontend_dir = os.path.join(get_script_path(), 'frontend')
    print("正在安装前端依赖...")
    subprocess.run(['npm', 'install'], cwd=frontend_dir, check=True)

def start_backend():
    """启动后端服务"""
    backend_dir = os.path.join(get_script_path(), 'backend')
    print("正在启动后端服务...")
    proc = subprocess.Popen(
        [sys.executable, '-m', 'uvicorn', 'main:app', '--reload', '--host', '0.0.0.0', '--port', '8000'],
        cwd=backend_dir,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT
    )
    return proc

def start_frontend():
    """启动前端服务"""
    frontend_dir = os.path.join(get_script_path(), 'frontend')
    print("正在启动前端服务...")
    proc = subprocess.Popen(
        ['npm', 'run', 'dev'],
        cwd=frontend_dir,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT
    )
    return proc

def main():
    print("=" * 50)
    print("万能视频下载器启动器")
    print("=" * 50)
    
    # 检查目录
    if not os.path.exists('backend'):
        print("错误: 未找到 backend 目录")
        sys.exit(1)
    if not os.path.exists('frontend'):
        print("错误: 未找到 frontend 目录")
        sys.exit(1)
    
    # 安装依赖
    try:
        install_backend_deps()
        install_frontend_deps()
    except Exception as e:
        print(f"安装依赖失败: {e}")
        sys.exit(1)
    
    # 启动服务
    backend_proc = None
    frontend_proc = None
    
    try:
        backend_proc = start_backend()
        print("后端服务启动中 (http://localhost:8000)...")
        time.sleep(3)  # 等待后端启动
        
        frontend_proc = start_frontend()
        print("前端服务启动中 (http://localhost:3000)...")
        
        print("\n" + "=" * 50)
        print("服务已启动!")
        print("- 前端: http://localhost:3000")
        print("- 后端: http://localhost:8000")
        print("- API文档: http://localhost:8000/docs")
        print("=" * 50)
        print("\n按 Ctrl+C 停止服务\n")
        
        # 等待进程
        while True:
            time.sleep(1)
            
    except KeyboardInterrupt:
        print("\n正在停止服务...")
    finally:
        if backend_proc:
            backend_proc.terminate()
        if frontend_proc:
            frontend_proc.terminate()
        print("服务已停止")

if __name__ == '__main__':
    main()
