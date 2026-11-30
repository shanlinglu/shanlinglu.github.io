---
title: 从无穷远处算一块面积
description: 高斯钟形、越来越密的波纹、双曲正割，以及一个可以展开成三角形的单位方格，给出七种积分路线。
---

怎样对一条无限长的曲线求面积？读数里至少可能有两层误差。我们先把积分区域截成有限大小，丢掉的部分叫尾项；再在有限区域内求积，还要控制网格误差。下文的高斯、正弦、菲涅耳和双曲正割四幅记录图单独考察第一层，把截断积分本身算到较高精度。其余三幅则实际改变求积网格。

## 高斯积分的平方

令 $G=\int_0^\infty e^{-x^2}dx$。这个积分没有初等原函数，但把它平方后，两个独立变量正好凑成 $x^2+y^2$。在第一象限改用极坐标，雅可比行列式给出面积因子 $r$：

$$
G^2=\iint_{x,y\ge0} e^{-(x^2+y^2)}dx\,dy
=\int_0^{\pi/2}d\theta\int_0^\infty re^{-r^2}dr=\frac{\pi}{4}.
$$

极角里的 $\pi/2$ 用来证明恒等式。实际算法只积一条实轴上的指数函数，再取 $\pi_R=4G_R^2$，其中 $G_R=\int_0^R e^{-x^2}dx$。当 $R>0$ 时，尾部用 $1\le x/R$ 控制，得 $0<G-G_R\le e^{-R^2}/(2R)$。还可以将真值夹在 $4G_R^2$ 与 $4(G_R+e^{-R^2}/(2R))^2$ 之间。例如 $R=2$ 时已经接近 $3.1123$。若用带误差上界的求积器算 $G_R$，把积分上下界一并平方，就能继续保留精度保证。[MathWorld · 高斯积分](https://mathworld.wolfram.com/GaussianIntegral.html)

## 狄利克雷正弦积分

曲线 $\sin x/x$ 的相邻波瓣正负交错，绝对面积的总和发散，有符号面积却收敛。为说明它的值，先加一道指数阻尼。固定 $a>0$，对参数 $b$ 求导：

$$
F_a(b)=\int_0^\infty e^{-ax}\frac{\sin(bx)}x\,dx,\qquad
F'_a(b)=\int_0^\infty e^{-ax}\cos(bx)\,dx=\frac a{a^2+b^2}.
$$

利用 $F_a(0)=0$ 积回去，得 $F_a(1)=\arctan(1/a)$。$a\downarrow0$ 时右侧趋于 $\pi/2$。有限区间上可以直接取极限，余下部分利用 $e^{-ax}/x$ 单调递减分部积分，绝对值一致不超过 $2/R$；这就把阻尼极限与通常的反常积分接了起来。因此取 $P_R=2\int_0^R(\sin x)/x\,dx$，有 $|P_R-\pi|\le4/R$。原点用连续值 $1$。例如 $R=4$ 时 $P_R\approx3.51641$，可能从上方越过目标。步长还须解析振荡，光把积分区间拉长并不能控制数值求积误差。[NIST DLMF · 正弦积分及其余弦辅助函数](https://dlmf.nist.gov/6.2) · [NIST DLMF · 大参数展开](https://dlmf.nist.gov/6.12)

## 菲涅耳衍射的波纹

换成 $\sin(x^2)$，波纹越来越密，振幅却始终为一。取 $\varepsilon>0$，把高斯积分的正实系数延拓到正实部的复平面。平方根取在正实轴为正的支：

$$
\int_0^\infty e^{-(\varepsilon-i)x^2}dx=\frac{\sqrt{\pi}}{2\sqrt{\varepsilon-i}}
\ \longrightarrow\ \frac{\sqrt{\pi}}2 e^{i\pi/4}.
$$

右侧的虚部为 $\sqrt{\pi/8}$，所以 $\pi_R=8(\int_0^R\sin(x^2)\,dx)^2$。要判断这样撤掉阻尼是否合理，令 $t=x^2$，尾部成为 $\frac12\int_{R^2}^\infty e^{-\varepsilon t}\sin(t)t^{-1/2}dt$。对单调衰减的振幅分部积分，给出一致上界 $1/R$，足以过渡到普通极限。$R=1$ 时可直接求和 $1/3-1/(3!7)+1/(5!11)-\cdots$。这里采用相位 $x^2$；手册常用 $\pi x^2/2$，两种归一化通过线性换元互相转换。等距求积若越过许多波峰仍只取一个点，会读到错误的面积。[NIST DLMF · 菲涅耳积分的定义](https://dlmf.nist.gov/7.2) · [MathWorld · 菲涅耳积分](https://mathworld.wolfram.com/FresnelIntegrals.html)

## 双曲正割的指数尾部

对阶梯式逼近特别友好的是两端指数衰减、又没有振荡的函数。令 $u=e^x$，从定义 $\cosh x=(e^x+e^{-x})/2$ 立即得到

$$
\int_{-\infty}^{\infty}\frac{dx}{\cosh x}
=2\int_0^\infty\frac{du}{1+u^2}=\pi.
$$

截到 $[-R,R]$ 后，估值 $H_R=4\arctan(\tanh(R/2))$ 由原函数或正切加法公式得到。在 $x\ge R$，$\operatorname{sech} x\le2e^{-x}$，所以 $0<\pi-H_R<4e^{-R}$。$R=8$ 就能把截断误差压在 $0.00135$ 以内。数值求和时可以直接用 $2e^{-|x|}/(1+e^{-2|x|})$ 计算高度，避免为小小的尾部计算巨大的 $e^{|x|}$。[NIST DLMF · 反三角函数](https://dlmf.nist.gov/4.23) · [NIST DLMF · 双曲函数的导数](https://dlmf.nist.gov/4.34)

## 双指数变量代换

从半圆面积 $\pi=2\int_{-1}^1\sqrt{1-x^2}\,dx$ 出发。图形两端的切线竖直，等距模板的高阶误差估计在这里遇到困难。令 $x=\tanh(\sinh t)$，$t$ 走遍实轴时 $x$ 恰好走遍 $(-1,1)$。雅可比和根式各贡献一份双曲正割，化简为

$$
\pi=\int_{-\infty}^{\infty}\frac{2\cosh t}{\cosh^3(\sinh t)}\,dt
\ \approx\ h\sum_{k=-K}^K\frac{2\cosh(kh)}{\cosh^3(\sinh(kh))}.
$$

这里把通常 $\tanh(c\sinh t)$ 中可调的正尺度取为 $c=1$，只需指数和四则运算。$t\to+\infty$ 时，分母近似 $\exp(3e^t/2)/8$，压倒分子的指数增长；负半轴由对称性处理。仅增加 $K$ 会留下固定步长的离散误差。图中取 $h=1/m,K=m^2$，使 $h$ 趋零且 $Kh$ 趋无穷。要复核结果，可先固定 $h$ 扩展截断，直到尾项足够小，再减半 $h$ 检查网格影响。大 $|t|$ 时宜用对数计算或按尾界停止。[David H. Bailey · Tanh-Sinh High-Precision Quadrature](https://www.davidhbailey.com/dhbpapers/dhb-tanh-sinh.pdf)

## 把单位方格换成三角形

考虑正方形内的正函数 $1/(1-x^2y^2)$。它在右上角发散，却有有限体积。Beukers、Kolk 与 Calabi 的代换把积分变成一个三角形的面积。取 $u,v>0,\ u+v<\pi/2$，令

$$
x=\frac{\sin u}{\cos v},\quad y=\frac{\sin v}{\cos u},\qquad
\det\frac{\partial(x,y)}{\partial(u,v)}=1-\tan^2u\tan^2v=1-x^2y^2.
$$

这里 $x,y$ 都小于一。反过来由 $\sin^2 u=x^2(1-y^2)/(1-x^2y^2)$ 和对称的 $v$ 式，可以唯一找回第一象限内的角；$x<1$ 蕴含 $u+v<\pi/2$。因此积分 $J$ 恰为直角边长 $\pi/2$ 的三角形面积 $\pi^2/8$。实际算时在单位方格中取 $n\times n$ 个小格中点，积出 $J_n$ 再取 $\sqrt{8J_n}$。例如仅取正中央，给出 $\sqrt{128/15}\approx2.92119$。每格中逐坐标的凸性保证中点面积偏小。去掉顶角小方块后，余部连续，网格可令误差趋零；顶角小方块的真实积分趋零，同时也约束了那里中点和的误差。另一条验证路线是展开几何级数得到 $J=\sum_{k\ge0}(2k+1)^{-2}$。[Z. Silagadze · Beukers–Kolk–Calabi 换元与偶数 ζ 值](https://arxiv.org/abs/1003.3602)

## 双纽线的两个互补积分

令 $A=\int_0^1(1-x^4)^{-1/2}dx$，$B=\int_0^1 x^2(1-x^4)^{-1/2}dx$。第一个与伯努利双纽线的弧长有关。令 $u=x^4$，分别得到 $A=\tfrac14\mathrm B(1/4,1/2)$ 与 $B=\tfrac14\mathrm B(3/4,1/2)$。用贝塔函数的伽马商表示，相乘时四分之三处的值恰好约掉：

$$
AB=\frac{\Gamma(1/4)\Gamma(1/2)^2}{16\Gamma(5/4)}
=\frac{\Gamma(1/2)^2}{4}=\frac{\pi}{4}.
$$

为什么第一个积分是弧长？取双纽线的极坐标方程 $r^2=\cos(2\theta)$。沿第一象限的一段从原点走到最右端，$r$ 由零增至一。微分给出 $|r\,d\theta/dr|=r^2/\sqrt{1-r^4}$，于是弧长元 $ds=\sqrt{1+(r\,d\theta/dr)^2}\,dr=dr/\sqrt{1-r^4}$，积起来正好是 $A$。[MathWorld · 双纽线的弧长](https://mathworld.wolfram.com/Lemniscate.html)

最后两步用到 $\Gamma(z+1)=z\Gamma(z)$ 和高斯积分。实际求积还能直接消去端点奇性。设 $x=1-t^2$，则 $A$ 在 $[0,1]$ 上的新被积函数是 $a(t)=2/\sqrt{4-6t^2+4t^4-t^6}$，$B$ 的被积函数只需再乘 $(1-t^2)^2$。两者都光滑，用相同的 $n$ 个中点求出 $A_n,B_n$，最后相乘。两项各有 $O(n^{-2})$ 绝对误差，因此乘积 $4A_nB_n$ 也有二阶保证。[NIST DLMF · 贝塔积分](https://dlmf.nist.gov/5.12) · [NIST DLMF · 伽马函数递推](https://dlmf.nist.gov/5.5)
