<div align="center">

# 🔥 TorchCode · 中文版

**PyTorch 版的刷题平台：从零实现 softmax、attention、GPT-2 等 41 道题，提交后自动判题。**

这个仓库复刻自 [duoan/TorchCode](https://github.com/duoan/TorchCode)，在官方的独立网页界面上加了中文模式，并重新设计了做题页面。

[![基于 duoan/TorchCode](https://img.shields.io/badge/fork%20of-duoan%2FTorchCode-ee4c2c)](https://github.com/duoan/TorchCode)
[![题目 41](https://img.shields.io/badge/题目-41-orange)](#题目)
[![只在本机](https://img.shields.io/badge/listens%20on-127.0.0.1-2da44e)](#安全)
[![许可证：MIT](https://img.shields.io/badge/license-MIT-2da44e)](#许可证与致谢)

[English (original README)](README.md) · **简体中文**

[界面](#界面) · [和官方版的区别](#和官方版的区别) · [快速开始](#快速开始) · [数据存在哪里](#数据存在哪里) · [同步官方更新](#同步官方更新)

</div>

> [!NOTE]
> 题目、判题程序和参考答案都来自官方仓库。这个版本改的是网页界面和它的后端：中文翻译、页面设计、自动保存、调试运行、参考答案页、进度同步和一键启动。截图里的做题进度是演示数据。

## 界面

<p align="center"><img src="assets/zh/problem.png" alt="做题页面：左边是中文题面，带难度、分类和已通过标记，公式正常渲染；右边是代码编辑器，顶部有题目选择、完成进度、中英切换和运行按钮" width="100%"></p>

左边看题，右边写代码。题面、提示和题解都有中文，公式用 KaTeX 渲染。顶部是题目选择、完成进度（`已完成 6/41`）、中英切换，以及 Redo、Reset、Run Debug、Run Tests 四个按钮。

### 按课程分类的题单

<p align="center"><img src="assets/zh/list.png" alt="题目列表：按基础算子与归一化、Attention 机制等分类分组，每组显示完成数，每题有难度圆点，已通过的题后面有绿色对勾" width="100%"></p>

41 道题按官方课程的六个分类排列：基础算子与归一化、Attention 机制、架构与微调、训练与优化、推理与解码、进阶与后训练。每组标出完成了几道，圆点颜色表示难度（绿简单、黄中等、红困难），通过的题打上对勾。

### 运行测试和调试

<table>
<tr>
<td width="50%"><img src="assets/zh/results.png" alt="测试结果：通过 (Accepted)，4 个测试用例全部通过，每个显示耗时，可以展开查看测试源码"></td>
<td width="50%"><img src="assets/zh/debug.png" alt="Debug 输出：运行题目自带的调试代码，显示打印出的输出形状和数值"></td>
</tr>
</table>

- **Run Tests**（或 `Shift+Enter`）：跑官方的判题用例。每个用例显示是否通过和耗时，可以展开看测试源码；出错时显示报错和简化后的调用栈。全部通过后，这道题自动标为"已通过"。
- **Run Debug**：先运行你的代码，再运行题目笔记本里自带的调试代码，显示打印输出。用来在提交前看看形状和数值对不对。

### 参考答案

<p align="center"><img src="assets/zh/solution.png" alt="参考答案标签页：上面是中文题解说明和公式，下面是参考实现代码，带复制按钮" width="100%"></p>

「参考答案」标签页显示官方的参考实现和中文题解说明，可以一键复制。

### 中英切换

<p align="center"><img src="assets/zh/english.png" alt="同一道题的英文原版页面：题面、按钮和标签都是英文" width="100%"></p>

右上角的 `中 / EN` 切换到英文原版，题面、分类和界面文字都会换成英文。选择会被记住，下次打开还是这个语言。

## 和官方版的区别

官方提供三种用法：Docker 版 JupyterLab、在线 Hugging Face Space，以及独立网页界面（Next.js + FastAPI）。这个版本只改了第三种，前两种保持原样。

| 功能 | 官方网页界面 | 这个版本 |
| :-- | :-- | :-- |
| 语言 | 英文 | 中文，可切换回英文原版 |
| 题目顺序 | 按文件名 | 按官方课程的分类和顺序 |
| 你写的代码 | 存在浏览器里，清浏览器数据或换浏览器就没了 | 存成 `data/submissions/` 里的 `.py` 文件；停止输入 3 秒后自动保存，`Cmd/Ctrl+S` 立即保存 |
| 调试 | 无 | Run Debug 运行题目自带的调试代码 |
| 参考答案 | 无 | 参考答案标签页 |
| 做题进度 | 存在浏览器里 | 写入 torch_judge 的 `data/progress.json`，可以标回未完成 |
| 启动 | 两个终端分别启动前后端 | `./start_ui.sh` 一条命令 |
| 后端访问 | 允许任何网页调用 | 只允许本机的 TorchCode 页面调用 |

其他小改动：

- 题目需要的 `import` 从笔记本里读取，不再写死在代码开头。
- 换成更深的配色和系统字体，页面不需要下载任何字体。
- 快捷键：`Shift+Enter` 运行测试；在编辑器外按 `Tab` 切换标签页。
- Reset 把代码恢复成题目初始模板；Redo 把已通过的题标回未完成，方便重做。

## 快速开始

需要：

- Python，装有 `torch`、`fastapi`、`uvicorn`（见 [`api/requirements.txt`](api/requirements.txt)）
- Node.js 和 npm

```sh
git clone https://github.com/jerrymaxxx8/TorchCode.git
cd TorchCode
python3 -m pip install -r api/requirements.txt
./start_ui.sh       # 启动并打开 http://localhost:3000，按 Ctrl+C 关闭
./stop_ui.sh        # 或者在另一个终端里关闭
```

第一次运行会自动安装前端依赖（约 600 MB）并构建前端，需要几分钟。之后再启动只要几秒；前端代码改过的话，它会自动重新构建。

**指定 Python 环境。** `start_ui.sh` 按这个顺序找 Python：环境变量 `TORCHCODE_PYTHON`、仓库根目录的 `local.env`、仓库里的 `.venv`、当前 `PATH` 里的 `python3`。如果你用 conda，可以在仓库根目录建一个 `local.env`：

```sh
TORCHCODE_PYTHON="$HOME/miniforge3/envs/你的环境名/bin/python"
```

`local.env` 不会进 git，你本机的路径不会被上传。

## 数据存在哪里

| 路径 | 内容 |
| :-- | :-- |
| `data/progress.json` | 哪些题通过了，以及最好成绩 |
| `data/submissions/<题目>.py` | 你在每道题里写的代码 |
| `local.env` | 本机的 Python 路径（可选） |

这些都在 `.gitignore` 里，不会被提交或上传。换电脑时，如果想保留进度和代码，需要自己把 `data/` 复制过去。

## 同步官方更新

仓库里配了两个远程：`origin` 是这个复刻，`upstream` 是官方仓库。官方有新题时：

```sh
git fetch upstream
git merge upstream/master
```

官方如果也改了网页界面（`web/src/app/page.tsx`、`api/main.py`），合并时可能会有冲突，需要手动处理。

## 安全

网页界面的后端会执行你提交的代码，所以它只监听 `127.0.0.1`，并且只接受来自 `http://localhost:3000` 或 `http://127.0.0.1:3000` 的请求。官方版本允许任何来源的网页调用它，也就是说，你开着 TorchCode 时，浏览器里的其他网页理论上也能让它执行代码。

## 题目

41 道题的完整列表、难度和说明见[官方 README](README.md#-problem-set)。

## 许可证与致谢

题目、判题程序、参考答案和原始界面都来自 [duoan/TorchCode](https://github.com/duoan/TorchCode)，作者 [@duoan](https://github.com/duoan) 及其贡献者。官方仓库在 `pyproject.toml` 和 README 中声明使用 MIT 许可证，这个复刻里的修改同样按 MIT 提供。
