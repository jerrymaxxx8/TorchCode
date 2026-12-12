<div align="center">

# 🔥 TorchCode · 中文版

**PyTorch 刷题平台：41 道题，从零实现 softmax、attention、GPT-2 block 等，写完一键判题。**

复刻自 [duoan/TorchCode](https://github.com/duoan/TorchCode)，加了中文模式，重新设计了网页界面，前后端一条命令启动。

[![基于 duoan/TorchCode](https://img.shields.io/badge/fork%20of-duoan%2FTorchCode-ee4c2c)](https://github.com/duoan/TorchCode)
[![题目 41](https://img.shields.io/badge/题目-41-orange)](#-题目列表)
[![不需要 GPU](https://img.shields.io/badge/GPU-不需要-brightgreen)](#这是什么)
[![只在本机](https://img.shields.io/badge/listens%20on-127.0.0.1-2da44e)](#安全)
[![许可证：MIT](https://img.shields.io/badge/license-MIT-2da44e)](#许可证与致谢)

[English](README.md) · **简体中文**

[这是什么](#这是什么) · [界面](#界面) · [怎么刷题](#怎么刷题) · [和官方版的区别](#和官方版的区别) · [快速开始](#快速开始) · [学习计划](#-学习计划) · [题目列表](#-题目列表)

</div>

<p align="center"><img src="assets/zh/problem.png" alt="做题页面：左边是中文题面，带难度、分类和已通过标记，公式正常渲染；右边是代码编辑器，顶部有题目选择、完成进度、中英切换和运行按钮" width="100%"></p>

> [!NOTE]
> 题目、判题程序和参考答案来自官方仓库，我改的是**独立网页界面**和它的后端：中文翻译、页面设计、自动保存、调试运行、参考答案页、进度同步、一键启动和安全限制。截图里的做题进度是演示数据。

## 这是什么

大模型和机器学习岗位的面试，常常要求不查资料、手写 `softmax`、`LayerNorm`、多头注意力，甚至完整的 Transformer block。光看论文和调库练不出来，得自己写一遍，再有人帮你检查写得对不对。

TorchCode 就是干这个的：每道题给你一个函数签名和题面，你用基础的 PyTorch 操作把它实现出来，判题程序会检查：

- **输出对不对**：和参考结果用 `torch.allclose` 比较；
- **梯度能不能正常回传**：用 autograd 检查反向传播；
- **形状和边界情况**：不同输入形状、数值稳定性等。

41 道题覆盖基础算子、注意力机制、模型结构、训练优化、推理解码和后训练（DPO、GRPO、PPO 等）。全部在 CPU 上运行，不需要 GPU，不需要联网，不需要注册。

官方提供了 JupyterLab 笔记本和网页界面两种做题方式。我平时用网页界面，所以在它的基础上做了这个中文版。

## 界面

### 做题页面

左边看题，右边写代码。题面、提示和题解都有中文，公式用 KaTeX 渲染（见上面的截图）。

- 顶部：题目下拉菜单、完成进度（如 `已完成 6/41`）、`中 / EN` 切换。
- 右上角四个按钮：**Redo**（把已通过的题标回未完成）、**Reset**（代码恢复成初始模板）、**Run Debug**、**Run Tests**。
- 题面最下方有一条提示，卡住时可以看一眼，不会直接给出答案。

### 按分类排列的题单

<p align="center"><img src="assets/zh/list.png" alt="题目列表：按基础算子与归一化、Attention 机制等分类分组，每组显示完成数，每题有难度圆点，已通过的题后面有绿色对勾" width="100%"></p>

题目按官方课程的六个分类和推荐顺序排列。每个分类标出完成了几道；圆点颜色表示难度（绿：简单，黄：中等，红：困难）；通过的题后面有对勾。

### 运行测试和调试

<table>
<tr>
<td width="50%"><img src="assets/zh/results.png" alt="测试结果：通过 (Accepted)，4 个测试用例全部通过，每个显示耗时，可以展开查看测试源码"></td>
<td width="50%"><img src="assets/zh/debug.png" alt="Debug 输出：运行题目自带的调试代码，显示打印出的输出形状和数值"></td>
</tr>
</table>

- **Run Tests**（快捷键 `Shift+Enter`）：跑官方判题用例。每个用例显示通过与否和耗时，可以展开看测试源码；出错时显示报错信息和精简后的调用栈。全部通过后，这道题自动标为"已通过"。
- **Run Debug**：先运行你的代码，再运行题目笔记本里自带的调试代码，显示 `print` 的输出。适合提交前先看看形状和数值。

### 参考答案

<p align="center"><img src="assets/zh/solution.png" alt="参考答案标签页：上面是中文题解说明和公式，下面是参考实现代码，带复制按钮" width="100%"></p>

「参考答案」标签页显示官方参考实现和中文题解说明，可以一键复制。建议自己写完、通过之后再看，对比一下思路。

### 中英切换

<p align="center"><img src="assets/zh/english.png" alt="同一道题的英文原版页面：题面、按钮和标签都是英文" width="100%"></p>

右上角 `中 / EN` 切换到英文原版，题面、分类和界面文字都会换成英文。语言选择会被记住。

## 怎么刷题

1. 在左上角选一道题，读题面，看清要实现的函数和输入输出形状。
2. 在右边编辑器里写代码。判题程序不会禁止 `torch.softmax` 这类现成函数，但练习的意义在于只用基础操作自己写出来。
3. 想看中间结果就点 **Run Debug**，或者在代码里自己加 `print`。
4. 写完点 **Run Tests**（或按 `Shift+Enter`），看每个用例是否通过。
5. 卡住了先看题面底部的提示，还不行再看「参考答案」。
6. 过一段时间想重练，点 **Redo** 标回未完成，点 **Reset** 清空代码，从头再写一遍。

代码停止输入 3 秒后自动保存，也可以按 `Cmd/Ctrl+S` 立即保存。关掉页面或重启电脑，下次打开还在。

## 和官方版的区别

官方有三种用法：Docker 里的 JupyterLab、在线的 Hugging Face Space 和 Colab，以及独立网页界面（Next.js + FastAPI）。这个版本只改了第三种，前两种保持原样。

| 功能 | 官方网页界面 | 这个版本 |
| :-- | :-- | :-- |
| 语言 | 英文 | 中文，可切换回英文原版 |
| 题目顺序 | 按文件名 | 按官方课程的分类和顺序 |
| 你写的代码 | 存在浏览器里，清浏览器数据或换浏览器就没了 | 存成 `data/submissions/` 里的 `.py` 文件；停止输入 3 秒后自动保存 |
| 调试 | 无 | Run Debug 运行题目自带的调试代码 |
| 参考答案 | 无 | 参考答案标签页 |
| 做题进度 | 存在浏览器里 | 写入 torch_judge 的 `data/progress.json`，可以标回未完成 |
| 启动 | 两个终端分别启动前后端 | `./start_ui.sh` 一条命令 |
| 后端访问 | 允许任何网页调用 | 只允许本机的 TorchCode 页面调用 |

其他小改动：

- 题目需要的 `import` 从笔记本里读取，不再写死在代码开头。
- 换成更深的配色和系统字体，页面不需要下载任何字体。
- 在编辑器外按 `Tab` 可以切换「题目 / 参考答案」标签页。

## 工作原理

<p align="center"><img src="assets/zh/how-it-works_zh.svg" alt="结构图：浏览器里的 Next.js 页面通过 HTTP 调用本机 8000 端口的 FastAPI 后端；后端启动时读取 templates、solutions 和中文翻译，运行代码时调用 torch_judge，并读写 data 目录里的进度和代码" width="100%"></p>

- **前端**（`web/`）：Next.js 页面，编辑器是 Monaco（VS Code 用的那个），题面用 Markdown 和 KaTeX 渲染。
- **后端**（`api/`）：FastAPI。启动时从 `templates/` 和 `solutions/` 里的笔记本解析出题面、起始代码、调试代码和参考答案，再合并 `translations_zh.json` 里的中文内容。
- **判题**（`torch_judge/`）：官方的判题包，执行你的代码并跑测试用例。
- **你的数据**（`data/`）：进度和代码都存在这里，不进 git。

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

> [!TIP]
> 不想装在本机？官方的 [Hugging Face Space](https://huggingface.co/spaces/duoan/TorchCode)、Colab 和 Docker 用法都还能用，见[官方仓库](https://github.com/duoan/TorchCode#-quick-start)。那些是英文的 JupyterLab 笔记本，不是这个网页界面。

## 数据存在哪里

| 路径 | 内容 |
| :-- | :-- |
| `data/progress.json` | 哪些题通过了、尝试次数和最快用时 |
| `data/submissions/<题目>.py` | 你在每道题里写的代码 |
| `local.env` | 本机的 Python 路径（可选） |

这些都在 `.gitignore` 里，不会被提交或上传。换电脑时，如果想保留进度和代码，需要自己把 `data/` 复制过去。

## 📅 学习计划

官方建议的节奏：总共 12–16 小时，分 3–4 周完成，适合有截止日期的面试准备。

| 周 | 重点 | 题目 | 用时 |
| :-: | :-- | :-- | :-: |
| **1** | 🧱 基础 | ReLU → Softmax → 交叉熵 → Dropout → Embedding → GELU → Linear → LayerNorm → BatchNorm → RMSNorm → SwiGLU MLP → Conv2d | 2–3 小时 |
| **2** | 🧠 注意力 | 缩放点积注意力 → 多头注意力 → 交叉注意力 → 因果注意力 → GQA → KV Cache → 滑动窗口 → RoPE → 线性注意力 → Flash Attention | 3–4 小时 |
| **3** | 🏗️ 结构与训练 | GPT-2 Block → LoRA → MoE → ViT Patch → Adam → 余弦学习率 → 梯度裁剪 → 梯度累积 → Kaiming 初始化 | 3–4 小时 |
| **4** | 🎯 推理与进阶 | Top-k/p 采样 → Beam Search → 投机解码 → BPE → INT8 量化 → DPO → GRPO → PPO → OPD，最后计时重刷 | 3–4 小时 |

## 📋 题目列表

41 道题，分六类，顺序和网页界面里一致。点题目名打开对应的题目笔记本。

> **面试频率**：🔥 = 很常考，⭐ = 常见，💡 = 新兴方向，答出来能加分

### 🧱 基础算子与归一化

机器学习编程面试的基本功，通常要求不借助 `torch.nn` 自己写出来。

| # | 题目 | 要实现 | 难度 | 频率 |
|:---:|------|--------|:----:|:----:|
| 1 | [实现 ReLU](templates/01_relu.ipynb) | `relu(x)` | 🟢 简单 | 🔥 |
| 2 | [实现 Softmax](templates/02_softmax.ipynb) | `my_softmax(x, dim)` | 🟢 简单 | 🔥 |
| 16 | [Cross-Entropy Loss（交叉熵损失）](templates/16_cross_entropy.ipynb) | `cross_entropy_loss(logits, targets)` | 🟢 简单 | 🔥 |
| 17 | [实现 Dropout](templates/17_dropout.ipynb) | `MyDropout` (nn.Module) | 🟢 简单 | 🔥 |
| 18 | [Embedding 层](templates/18_embedding.ipynb) | `MyEmbedding` (nn.Module) | 🟢 简单 | 🔥 |
| 19 | [GELU 激活函数](templates/19_gelu.ipynb) | `my_gelu(x)` | 🟢 简单 | ⭐ |
| 20 | [Kaiming 初始化](templates/20_weight_init.ipynb) | `kaiming_init(weight)` | 🟢 简单 | ⭐ |
| 21 | [Gradient Norm Clipping（梯度范数裁剪）](templates/21_gradient_clipping.ipynb) | `clip_grad_norm(params, max_norm)` | 🟢 简单 | ⭐ |
| 31 | [Gradient Accumulation（梯度累积）](templates/31_gradient_accumulation.ipynb) | `accumulated_step(model, opt, ...)` | 🟢 简单 | 💡 |
| 3 | [Simple Linear 层（全连接层）](templates/03_linear.ipynb) | `SimpleLinear` (nn.Module) | 🟡 中等 | 🔥 |
| 4 | [实现 LayerNorm](templates/04_layernorm.ipynb) | `my_layer_norm(x, γ, β)` | 🟡 中等 | 🔥 |
| 7 | [实现 BatchNorm](templates/07_batchnorm.ipynb) | `my_batch_norm(x, γ, β)` | 🟡 中等 | ⭐ |
| 8 | [实现 RMSNorm](templates/08_rmsnorm.ipynb) | `rms_norm(x, weight)` | 🟡 中等 | ⭐ |
| 15 | [SwiGLU MLP](templates/15_mlp.ipynb) | `SwiGLUMLP` (nn.Module) | 🟡 中等 | ⭐ |
| 22 | [2D Convolution（二维卷积）](templates/22_conv2d.ipynb) | `my_conv2d(x, weight, ...)` | 🟡 中等 | 🔥 |

### 🧠 Attention 机制

只要岗位和大模型或 Transformer 有关，基本都会被问到其中至少一道。

| # | 题目 | 要实现 | 难度 | 频率 |
|:---:|------|--------|:----:|:----:|
| 23 | [Multi-Head Cross-Attention（多头交叉注意力）](templates/23_cross_attention.ipynb) | `MultiHeadCrossAttention` (nn.Module) | 🟡 中等 | ⭐ |
| 5 | [Softmax Attention（缩放点积注意力）](templates/05_attention.ipynb) | `scaled_dot_product_attention(Q, K, V)` | 🔴 困难 | 🔥 |
| 6 | [Multi-Head Attention (MHA)](templates/06_multihead_attention.ipynb) | `MultiHeadAttention` (nn.Module) | 🔴 困难 | 🔥 |
| 9 | [Causal Self-Attention（因果自注意力）](templates/09_causal_attention.ipynb) | `causal_attention(Q, K, V)` | 🔴 困难 | 🔥 |
| 10 | [Grouped Query Attention (GQA)](templates/10_gqa.ipynb) | `GroupQueryAttention` (nn.Module) | 🔴 困难 | ⭐ |
| 11 | [Sliding Window Attention（滑动窗口注意力）](templates/11_sliding_window.ipynb) | `sliding_window_attention(Q, K, V, w)` | 🔴 困难 | ⭐ |
| 12 | [Linear Self-Attention（线性自注意力）](templates/12_linear_attention.ipynb) | `linear_attention(Q, K, V)` | 🔴 困难 | 💡 |
| 14 | [KV Cache Attention](templates/14_kv_cache.ipynb) | `KVCacheAttention` (nn.Module) | 🔴 困难 | 🔥 |
| 24 | [RoPE（旋转位置编码）](templates/24_rope.ipynb) | `apply_rope(q, k)` | 🔴 困难 | 🔥 |
| 25 | [FlashAttention（分块在线版）](templates/25_flash_attention.ipynb) | `flash_attention(Q, K, V, block_size)` | 🔴 困难 | 💡 |

### 🏗️ 架构与微调

把前面的组件组装成完整的模块。

| # | 题目 | 要实现 | 难度 | 频率 |
|:---:|------|--------|:----:|:----:|
| 26 | [LoRA（低秩适配）](templates/26_lora.ipynb) | `LoRALinear` (nn.Module) | 🟡 中等 | ⭐ |
| 27 | [ViT Patch Embedding](templates/27_vit_patch.ipynb) | `PatchEmbedding` (nn.Module) | 🟡 中等 | 💡 |
| 13 | [GPT-2 Transformer Block](templates/13_gpt2_block.ipynb) | `GPT2Block` (nn.Module) | 🔴 困难 | ⭐ |
| 28 | [Mixture of Experts (MoE)](templates/28_moe.ipynb) | `MixtureOfExperts` (nn.Module) | 🔴 困难 | ⭐ |

### ⚙️ 训练与优化

| # | 题目 | 要实现 | 难度 | 频率 |
|:---:|------|--------|:----:|:----:|
| 40 | [Linear Regression（线性回归三种实现）](templates/40_linear_regression.ipynb) | `LinearRegression` (3 methods) | 🟡 中等 | 🔥 |
| 29 | [Adam 优化器](templates/29_adam.ipynb) | `MyAdam` | 🟡 中等 | ⭐ |
| 30 | [Cosine LR Scheduler（带 Warmup）](templates/30_cosine_lr.ipynb) | `cosine_lr_schedule(step, ...)` | 🟡 中等 | ⭐ |

### 🎯 推理与解码

| # | 题目 | 要实现 | 难度 | 频率 |
|:---:|------|--------|:----:|:----:|
| 32 | [Top-k / Top-p (Nucleus) Sampling](templates/32_topk_sampling.ipynb) | `sample_top_k_top_p(logits, ...)` | 🟡 中等 | 🔥 |
| 33 | [Beam Search（束搜索解码）](templates/33_beam_search.ipynb) | `beam_search(log_prob_fn, ...)` | 🟡 中等 | 🔥 |
| 34 | [Speculative Decoding（投机解码）](templates/34_speculative_decoding.ipynb) | `speculative_decode(target, draft, ...)` | 🔴 困难 | 💡 |

### 🔬 进阶与后训练

| # | 题目 | 要实现 | 难度 | 频率 |
|:---:|------|--------|:----:|:----:|
| 35 | [Byte-Pair Encoding (BPE 分词)](templates/35_bpe.ipynb) | `SimpleBPE` | 🔴 困难 | 💡 |
| 36 | [INT8 Quantized Linear（权重量化线性层）](templates/36_int8_quantization.ipynb) | `Int8Linear` (nn.Module) | 🔴 困难 | 💡 |
| 37 | [DPO Loss（直接偏好优化损失）](templates/37_dpo_loss.ipynb) | `dpo_loss(chosen, rejected, ...)` | 🔴 困难 | 💡 |
| 38 | [GRPO Loss（组相对策略优化损失）](templates/38_grpo_loss.ipynb) | `grpo_loss(logps, rewards, group_ids, eps)` | 🔴 困难 | 💡 |
| 39 | [PPO Clipped Loss（近端策略优化截断损失）](templates/39_ppo_loss.ipynb) | `ppo_loss(new_logps, old_logps, advantages, clip_ratio)` | 🔴 困难 | 💡 |
| 41 | [OPD Loss（On-Policy 蒸馏损失）](templates/41_opd_loss.ipynb) | `opd_loss(student_logits, teacher_logits, ...)` | 🔴 困难 | 💡 |


## 同步官方更新

仓库里配了两个远程：`origin` 是这个复刻，`upstream` 是官方仓库。官方加了新题时：

```sh
git fetch upstream
git merge upstream/master
```

官方如果也改了网页界面（`web/src/app/page.tsx`、`api/main.py`）或 README，合并时可能会有冲突，需要手动处理。新题的中文翻译要补到 `api/translations_zh.json`，没有翻译的题会显示英文原文。

## 安全

网页界面的后端会执行你提交的代码，所以它只监听 `127.0.0.1`，并且只接受来自 `http://localhost:3000` 或 `http://127.0.0.1:3000` 的请求，还会检查请求的 Host，防止 DNS rebinding。

官方版本允许任何来源的网页调用后端。也就是说，你开着 TorchCode 时，浏览器里的其他网页理论上也能让它执行代码。

## 许可证与致谢

题目、判题程序、参考答案、学习计划和原始界面都来自 [duoan/TorchCode](https://github.com/duoan/TorchCode)，作者 [@duoan](https://github.com/duoan) 及[各位贡献者](https://github.com/duoan/TorchCode/graphs/contributors)。官方仓库在 `pyproject.toml` 和 README 中声明使用 MIT 许可证，这个复刻里的修改同样按 MIT 提供。

喜欢这个项目的话，请也去给[官方仓库](https://github.com/duoan/TorchCode)点个 Star。
