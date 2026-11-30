---
title: 从一把米到生日碰撞
description: 比较十二个概率实验，分清无偏性、抽样波动、有限总体偏差和随机模型的选择。
---

把米撒到纸上时，最值得保留的是原始读数：总共投了几次，其中几次命中？同样的一张纸，上下对称地放两粒米，或者每一小格只放一粒，都会改变波动。后面用到“随机方向”时，计算机从圆盘均匀取点再归一化就能生成方向，无须预先把随机数乘以 $2\pi$。

图中的模拟统一使用可复算的伪随机数。各方法从 $s_0=314159$ 开始，每取一个数先算 $s_{j+1}=(1664525s_j+1013904223)\bmod 2^{32}$，再取 $U=s_{j+1}/2^{32}$。取圆盘样本时依次用两个 $U$ 产生坐标，拒绝圆外点、原点及圆周点后重抽；整圆盘坐标用 $2U-1$，第一象限坐标用 $U$。概率推导中的独立均匀抽样是理论模型，图里的固定序列用于复算一次轨迹。

## 四分之一圆投点

独立取 $X,Y$ 均匀分布于 $[0,1]$，令 $I=\mathbf1_{X^2+Y^2\le1}$。单位正方形内四分之一圆占面积 $\pi/4$，故 $p=P(I=1)=\pi/4$。投 $N$ 个独立点，共命中 $H$ 次，由二项分布的均值和方差得到

$$
\widehat\pi=4H/N,\qquad E\widehat\pi=\pi,\qquad
\operatorname{Var}(\widehat\pi)=\frac{16p(1-p)}{N}.
$$

若 $100$ 粒米有 $79$ 粒入圆，得到 $3.16$；用 $\hat p=0.79$ 代入，估计标准误约为 $0.163$。标准误描述重复投点时的典型散布，单次实验的结果可能偏得更多。图中的种子前 $100$ 个点恰有 $75$ 个命中，得到 $3.00$。独立样本数乘以四，标准差才减半。[MathWorld · 蒙特卡洛积分](https://mathworld.wolfram.com/MonteCarloIntegration.html)

## 只抽横坐标的条件平均

某粒米的横坐标已经是 $x$ 时，纵坐标必须落在 $0$ 至 $\sqrt{1-x^2}$ 才会命中。这个区间长度就是条件概率 $E(I\mid X=x)$，可以直接记账。例如抽到 $x=0.6$，记 $0.8$ 次命中。用全部 $N$ 个横坐标求均值得

$$
\widehat\pi=\frac4N\sum_{i=1}^N\sqrt{1-X_i^2},\qquad
\operatorname{Var}(\widehat\pi)=\frac{16}{N}\left(\frac23-\frac{\pi^2}{16}\right).
$$

期望仍然是四分之一圆面积乘 $4$。方差式的 $2/3$ 来自 $\int_0^1(1-x^2)\,dx$；另一项是均值的平方。与二元投点相比，这个方差约为原来的 $29.6\%$，省掉的是同一横坐标下纵坐标造成的随机波动。固定序列前 $100$ 个横坐标得到 $3.092565$。[PBRT · 蒙特卡洛估计量与方差](https://pbr-book.org/4ed/Monte_Carlo_Integration/Monte_Carlo_Basics)

## 每个小格各投一点

把单位方形分成 $m\times m$ 个相等小格，每格独立均匀投一点。令第 $j$ 格中圆所占的面积比例为 $p_j$，命中标记为 $I_j$。所有小格等面积，所以整个四分之一圆的面积恰为 $\sum_j p_j/m^2$，于是

$$
\widehat\pi=\frac4{m^2}\sum_j I_j,\qquad
\operatorname{Var}(\widehat\pi)=\frac{16}{m^4}\sum_j p_j(1-p_j).
$$

纯内格与纯外格的 $p_j$ 为 $1$ 或 $0$，完全不贡献方差。圆弧沿横、纵方向都单调，穿过每条内部横线和竖线各至多一次，故至多 $2m$ 个格有非零方差。用 $p_j(1-p_j)\le1/4$ 得标准差 $\le\sqrt8\,m^{-3/2}$。样本数 $N=m^2$，即 $O(N^{-3/4})$。例如示范的 $4\times4$ 格命中 $14$ 次，读数 $3.5$。这项改善依赖平滑且长度有限的边界。[PBRT · 分层抽样与分层方差](https://pbr-book.org/4ed/Monte_Carlo_Integration/Improving_Efficiency)

## 关于方格中心的对偶投点

抽一个均匀点 $(X,Y)$，同时检查 $(1-X,1-Y)$，设两个命中标记为 $I,J$。每个点单独看都均匀，因此用 $Z=(I+J)/2$ 估计 $p=\pi/4$ 仍然无偏。若 $X+Y\le1$，则 $X^2+Y^2\le(X+Y)^2\le1$；若 $X+Y\ge1$，反射后的点满足同样条件。每一对至少命中一次，因此 $P(I=J=1)=2p-1$。

$$
\operatorname{Cov}(I,J)=(2p-1)-p^2=-(1-p)^2,\qquad
\operatorname{Var}(Z)=\frac{p(1-p)-(1-p)^2}{2}.
$$

例如 $(0.2,0.3)$ 命中，反射后的 $(0.8,0.7)$ 落在圆外，这一对贡献 $4Z=2$；若两点都命中则贡献 $4$。把 $N$ 对取平均，标准差仍是 $O(N^{-1/2})$，同样做 $2N$ 次圆内判定时，估值方差是独立投点的 $(2p-1)/p\approx72.7\%$。固定种子的前 $100$ 对给出 $3.14$。[PBRT · 方差、协方差与抽样效率](https://pbr-book.org/4ed/Monte_Carlo_Integration/Improving_Efficiency)

## 布丰投针

地板上平行线相距 $d$，针长 $\ell\le d$。假设针的中点在一个线间距内均匀，方向各向同性，位置和方向独立。记 $Y$ 为中点到最近线的距离，$\Theta$ 为针与线的锐角。则 $Y$ 在 $[0,d/2]$ 均匀，$\Theta$ 在 $[0,\pi/2]$ 均匀。相交条件为 $Y\le(\ell/2)\sin\Theta$，对方向取平均得

$$
p=\frac2\pi\int_0^{\pi/2}\frac{\ell\sin\theta}{d}\,d\theta
=\frac{2\ell}{\pi d},\qquad \widehat\pi=\frac{2\ell N}{dH}.
$$

若 $\ell=d$，投 $100$ 针有 $64$ 针碰线，读数为 $3.125$。当 $H=0$，倒数估值没有定义；长期频率趋向 $p$ 时，它才趋向 $\pi$。一阶误差传播给出相对标准误约 $\sqrt{(1-p)/(Np)}$。固定的摆针方向或避开接缝的落点都会使概率模型失效。图中通过第一象限盘内点除以自身长度取得方向的正弦。[MathWorld · 布丰短针的实验条件与概率](https://mathworld.wolfram.com/BuffonsNeedleProblem.html)

## 布丰–拉普拉斯方格投针

把地板改为宽 $a$、高 $b$ 的矩形网格，取 $\ell\le\min(a,b)$。给定针与横轴的夹角 $\theta\in[0,\pi/2]$，碰到竖线、横线的概率分别为 $u=\ell\cos\theta/a$ 和 $v=\ell\sin\theta/b$。中点的两个坐标独立，所以给定方向时，两者同时发生的概率是 $uv$。至少碰到一条线的概率需用容斥：

$$
p=\frac2\pi\int_0^{\pi/2}(u+v-uv)\,d\theta
=\frac{2\ell(a+b)-\ell^2}{\pi ab}.
$$

最后一项用到了 $\int_0^{\pi/2}\sin\theta\cos\theta\,d\theta=1/2$。在单位方格扔单位针时，命中概率升至 $3/\pi$，用 $3N/H$ 估算 $\pi$。固定种子的 $100$ 针有 $96$ 针命中，故得 $3.125$。碰到两条线算一次，重复记数会换掉所估计的概率。倒数变换带来有限样本偏差，典型相对误差依然按 $N^{-1/2}$ 衰减。[MathWorld · 布丰–拉普拉斯问题](https://mathworld.wolfram.com/Buffon-LaplaceNeedleProblem.html)

## 圆周随机弦的平均长度

在单位圆周上独立、均匀地抽两个端点。由旋转对称性，可固定第一点在 $(1,0)$，再把第二点反射到上半圆。两半径的较小夹角 $\Theta$ 就在 $[0,\pi]$ 上均匀，弦长 $L=2\sin(\Theta/2)$。于是

$$
E L=\frac1\pi\int_0^\pi2\sin(\theta/2)\,d\theta=\frac4\pi,\qquad
E L^2=\frac1\pi\int_0^\pi(2-2\cos\theta)\,d\theta=2.
$$

逐次量弦长，取 $\widehat\pi=4/\overline L$。例如平均弦长为 $1.27$ 时得 $3.14961$；相对标准误的一阶近似是 $\sqrt{2-(4/\pi)^2}/[(4/\pi)\sqrt N]$。“随机弦”的抽法要写清楚：若改为均匀抽取弦心到圆心的距离，夹角分布就会改变。图里用盘内点归一化生成圆周端点。[MathWorld · 圆周上两点的距离](https://mathworld.wolfram.com/CircleLinePicking.html)

## 圆盘内两点的平均距离

这次让 $X,Y$ 独立均匀地落在单位圆盘内部。差向量 $X-Y$ 取某个值 $z$ 的密度等于两单位盘平移 $z$ 后的重叠面积除以 $\pi^2$。设 $r=|z|$，由两个扇形扣去两个三角形，得透镜面积 $A(r)=2\arccos(r/2)-(r/2)\sqrt{4-r^2}$，定义域为 $0\le r\le2$。半径 $r$、厚 $dr$ 的环带面积是 $2\pi r\,dr$，再乘一次 $r$ 即得平均距离：

$$
E|X-Y|=\frac2\pi\int_0^2 r^2 A(r)\,dr
=\frac{2}{3\pi}\int_0^2 r^3\sqrt{4-r^2}\,dr
=\frac{128}{45\pi}.
$$

中间一步用 $A'(r)=-\sqrt{4-r^2}$ 分部积分，最后令 $u=4-r^2$，剩下多项式乘 $\sqrt u$。故 $\widehat\pi=128/(45\overline{|X-Y|})$。平均距离若为 $0.90$，读数为 $3.16049$。每次用新的一对盘内点，观测在 $[0,2]$ 内，样本均值的波动按 $N^{-1/2}$ 缩减；把同一批点相互配对会产生相关距离。[MathWorld · 圆盘内两点的距离](https://mathworld.wolfram.com/DiskLinePicking.html)

## 随机整数的最大公因数

独立、均匀地从 $1,\ldots,B$ 选两个整数 $a,b$，用辗转相除法检查 $\gcd(a,b)=1$。对某个素数 $p$，它同时整除两个大整数的极限概率是 $1/p^2$。对有限个不同素数，中国剩余定理给出可乘性；对全部素数取极限，得到互素概率 $\prod_p(1-p^{-2})=6/\pi^2$。更精确地，用容斥可以写出有限抽样范围内的真概率：

$$
p_B=\frac1{B^2}\sum_{d=1}^B\mu(d)\lfloor B/d\rfloor^2
=\frac6{\pi^2}+O\!\left(\frac{\log B}{B}\right).
$$

若有 $H>0$ 对互素，使用 $\sqrt{6N/H}$。例如 $1000$ 对中命中 $610$ 对，读数约 $3.13625$。这里有两种误差：重复抽样的标准误随 $N^{-1/2}$ 减小，有限上限 $B$ 带来的系统偏差要靠增大 $B$ 来压低。上一章的法里序列枚举了同一整数方形的全部互素点，因此可以核对抽样比例。[MathWorld · 两整数互素的概率](https://mathworld.wolfram.com/RelativelyPrime.html)

## 高斯样本的平均绝对值

令 $Z$ 为均值 $0$、方差 $1$ 的标准正态变量。把对称密度折到正半轴上，并令 $u=z^2/2$，便有

$$
E|Z|=\frac{2}{\sqrt{2\pi}}\int_0^\infty z e^{-z^2/2}\,dz
=\sqrt{\frac2\pi},\qquad \widehat\pi=\frac{2}{\overline{|Z|}^{\,2}}.
$$

可以仅靠均匀随机数、开方和对数来抽样。先在 $[-1,1]^2$ 独立取 $x,y$，保留 $0<q=x^2+y^2<1$ 的点；盘面积随半径平方增长，故 $q$ 均匀且与方向独立。新半径 $\sqrt{-2\log q}$ 的分布函数为 $1-e^{-r^2/2}$，配上原方向就产生二维标准正态向量，取第一分量 $Z=x\sqrt{-2\log q/q}$ 即可。

例如 $\overline{|Z|}=0.8$ 时得到 $3.125$。因 $E|Z|^2=1$，$\overline{|Z|}$ 的标准误为 $\sqrt{(1-2/\pi)/N}$，对平方倒数应用一阶误差传播即可估计读数的波动。若使用实测高斯噪声，原始量须先有独立标定的标准差。[Random Services · 正态分布](https://www.randomservices.org/random/special/Normal.html) · [MathWorld · 极坐标生成法](https://mathworld.wolfram.com/Box-MullerTransformation.html)

## 硬币游走回到原点

公平硬币正面向右一步，反面向左一步。走 $2n$ 步后回原点恰好要 $n$ 次正面，概率 $p_n=\binom{2n}{n}/4^n$。用斯特林公式 $n!\sim\sqrt{2\pi n}(n/e)^n$ 展开组合数，得到

$$
p_n=\frac1{\sqrt{\pi n}}\left(1-\frac1{8n}+O(n^{-2})\right),\qquad
\frac1{n p_n^2}=\pi\left(1+\frac1{4n}+O(n^{-2})\right).
$$

这个概率本身也能逐步算：$p_0=1$，$p_n=p_{n-1}(2n-1)/(2n)$，避开大阶乘。例如四步时 $p_2=6/16$，估值 $1/(2p_2^2)=32/9\approx3.55556$。若真投硬币，需要做许多轮独立的 $2n$ 步游走，用回返频率替代 $p_n$；$n$ 越大，回返本身越罕见。图中使用可精确计数的回返概率，单独看 $O(1/n)$ 的渐近偏差。[Random Services · 伯努利随机游走](https://www.randomservices.org/random/bernoulli/Walk.html) · [NIST DLMF §5.11 · 斯特林渐近展开](https://dlmf.nist.gov/5.11)

## 生日首次重复的等待时间

设有 $M$ 个等可能的生日，逐人入场，直到首次发生生日重复。令 $T$ 为包括最后一人所需的总人数。前 $k$ 人全都不同的概率与无放回的排列数有关，整数随机变量的期望又等于尾概率之和，故

$$
P(T>k)=\prod_{j=0}^{k-1}(1-j/M),\qquad ET=\sum_{k=0}^{M}P(T>k).
$$

为什么人数与 $\pi$ 有关？在 $k=\lfloor x\sqrt M\rfloor$ 的尺度，取对数展开：$\sum\log(1-j/M)=-k(k-1)/(2M)+O(k^3/M^2)\to-x^2/2$。取指数后，尾和除以 $\sqrt M$ 就变成高斯积分 $\int_0^\infty e^{-x^2/2}\,dx=\sqrt{\pi/2}$ 的黎曼和。用 $1-y\le e^{-y}$ 可给远端尾和加上可积的高斯上界，因此 $2(ET)^2/M\to\pi$。

例如 $M=2$，第二人重复与第三人重复各占一半，$ET=2.5$，估值 $6.25$，小日历带来的偏差相当大。图中用尾概率递推做精确求和到显示精度，若实际做实验，还需在固定 $M$ 下重复多次，再将平均等待人数代回公式。[Random Services · 生日模型](https://www.randomservices.org/random/urn/Birthday.html) · [MathWorld · 首次生日重合](https://mathworld.wolfram.com/BirthdayProblem.html)
