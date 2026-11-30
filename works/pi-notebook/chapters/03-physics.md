---
title: 用钟表、碰撞与物理场读出 π
description: 八个物理或动力学实验，连接可观测量、理想化模型与最终能相信的精度。
---

一把尺能从滚轮读出 $\pi$，一个计数器也能从物块的碰撞读出它。动手之前先问：装置真正提供的是距离、时间、频率，还是一次事件的计数？以下模型中的物理常数均须独立标定。图中注明了合成观测、数值轨道或理论模型的参数，方便把分辨率误差与模型偏差分别拿出来看。

## 让轮子滚过刻度尺

在刚性圆轮边缘做一处记号，量直径 $D$，从记号接触地面开始沿直线无滑动地滚过 $n$ 个整圈，再量轮心平移距离 $L$。接触点相对地面的瞬时速度为零，从而轮心线速度 $v=R\omega$。将它在整圈内积分得到 $L=R\cdot2\pi n$；换成可观测量就是

$$
\widehat\pi=\frac{L}{nD}.
$$

例如直径 $100.0\,\mathrm{mm}$ 的轮子，十圈若读得 $3142\,\mathrm{mm}$，对应估值 $3.142$。假如端点位置的总读数误差不超过 $\delta_L$，直径已知时，它只贡献 $\delta_L/(nD)$ 的绝对误差。直径本身的相对误差还会以近似相等的幅度进入比值；多滚几圈有助于端点读数，对同一把卡尺的系统偏差无能为力。轮胎压扁、滑动和偏心都会使滚动周长改变。[OpenStax · 无滑动滚动的运动学](https://openstax.org/books/university-physics-volume-1/pages/11-1-rolling-motion)

## 单摆周期与振幅修正

在摆长 $L$、重力加速度 $g$ 下，理想单摆满足 $\ddot\theta=-(g/L)\sin\theta$。小角度令 $\sin\theta\approx\theta$，得到角频率 $\sqrt{g/L}$ 和 $\widehat\pi=(T/2)\sqrt{g/L}$。若要知道角度多小才够，设摆从 $\theta_0$ 静止释放，以能量守恒写成 $\dot\theta^2=(2g/L)(\cos\theta-\cos\theta_0)$。把从最低点到最高点的时间乘四，再代入 $\sin(\theta/2)=k\sin u,\ k=\sin(\theta_0/2)$，得到

$$
T=4\sqrt{\frac Lg}\int_0^{\pi/2}\frac{du}{\sqrt{1-k^2\sin^2u}}
=2\pi\sqrt{\frac Lg}\left(1+\frac{\theta_0^2}{16}+O(\theta_0^4)\right).
$$

后一式来自被积函数的二项展开与 $\int_0^{\pi/2}\sin^2u\,du=\pi/4$。用 $T$ 反推时，小角公式总会把有限摆幅的影响算进 $\pi$；在 $\theta_0=0.2$ 弧度时，相对高估约 $0.25\%$。可用多个较小振幅，按 $\theta_0^2$ 作图后外推至零，或直接除以修正因子。图中用完整积分合成无阻尼周期，实摆还需计入摆长、阻尼和计时误差。[OpenStax · 单摆](https://openstax.org/books/university-physics-volume-1/pages/15-4-pendulums) · [NIST DLMF §19.5 · 完整椭圆积分的展开](https://dlmf.nist.gov/19.5)

## 伽尔佩林的碰撞计数

在一维无摩擦轨道左侧放一面墙，轻块 $m$ 静止在中间，重块 $M$ 从右向左运动。所有碰撞完全弹性，只数块间碰撞和轻块撞墙的总次数 $C$。为什么一串砰砰声能携带圆周率？把两块速度 $v,V$ 改写成坐标 $(u,w)=(\sqrt m\,v,\sqrt M\,V)$。系统总动能为 $(u^2+w^2)/2$，速度点始终在同一圆上。

撞墙把 $(u,w)$ 反射成 $(-u,w)$。两块相撞则保留沿 $(\sqrt m,\sqrt M)$ 的动量投影，反转垂直分量，等价于关于这条方向线反射。两条镜轴夹角是 $\alpha=\arctan\sqrt{m/M}$。在按质量加权的位置平面 $(\sqrt m\,x,\sqrt M\,X)$ 中，暂将物块写成满足 $0\le x\le X$ 的质点。墙对应竖直向上的射线 $x=0$，两块接触对应射线 $x=X$，两者也夹角 $\alpha$。遇到边界就把下一个楔形镜像铺开，运动轨迹由折线拉直为竖直向下的线。这条直线与墙轴的水平距离恒为正。沿直线从正无穷走到负无穷，从原点望过去的方向就从朝上连续转到朝下，扫过 $\pi$；真实出发点在第一个楔形内，先前没有越过任何边界。铺开的镜像边与起始竖直方向分别成 $\alpha,2\alpha,\ldots$ 角，所以穿过的射线对应正整数 $k$ 满足 $k\alpha<\pi$。等号时直线与那条射线平行。因此

$$
C=\left\lceil\frac{\pi}{\alpha}\right\rceil-1,\qquad
r=\sqrt{M/m},\qquad \widehat\pi=C/r.
$$

取 $r=1,10,100,1000$ 得 $C=3,31,314,3141$。为独立复算，两块碰撞按 $v'=((m-M)v+2MV)/(m+M)$、$V'=(2mv+(M-m)V)/(m+M)$ 更新，遇墙只令 $v'=-v$。由 $\pi-\alpha\le C\alpha<\pi$ 及 $\alpha=r^{-1}+O(r^{-3})$ 可得 $C/r=\pi+O(1/r)$。多一位精度大致要十倍碰撞，并要求质量比扩大百倍。[Galperin（2003）· Playing Pool with π](https://doi.org/10.1070/RD2003v008n04ABEH000252)

## 差分振子从过零时刻读数

考虑无量纲弹簧 $u''=-u,\ u(0)=0,\ u'(0)=1$。它的精确位移是 $\sin t$，首次正时间过零点就是 $\pi$。可以只用加减乘在“离散钟”上寻找这个时刻。取步长 $h<2$，令 $u_0=0,u_1=h$，用三个相邻位置近似加速度：

$$
u_{j+1}=(2-h^2)u_j-u_{j-1}.
$$

通过代入 $u_j=A\sin(j\phi)$ 得 $\cos\phi=1-h^2/2$，所以每步真实转过的数值相位是 $\phi=2\arcsin(h/2)=h+h^3/24+O(h^5)$。连续延拓的首次零点位于 $\pi h/\phi=\pi(1-h^2/24+O(h^4))$，故会略早出现。若 $u_j>0,u_{j+1}\le0$，再以 $h[j+u_j/(u_j-u_{j+1})]$ 线性插值，就能避免整整一步的计时取整误差，整体达到 $O(h^2)$。

例如 $h=1$ 时位置依次为 $0,1,1,0$，读数是 $3$；$h=1/64$ 时读数约为 $3.141561$。这里的零点是按运动方程找到的，读数过程无需调用正弦或输入圆周率。[OpenStax · 简谐运动与位移方程](https://openstax.org/books/university-physics-volume-1/pages/15-1-simple-harmonic-motion)

## 热脉冲的峰值与扩散

取足够长、均匀且可视为一维的细杆，扩散率为 $\kappa$。用相对环境的温升 $u(x,t)$ 及其总积分 $Q=\int u(x,t)\,dx$ 描述极窄的热脉冲。热方程 $u_t=\kappa u_{xx}$ 在无限直线上保持总积分。由尺度 $x\sim\sqrt{\kappa t}$，设 $u=t^{-1/2}F(x/\sqrt t)$，令 $\xi=x/\sqrt t$；代入得 $\kappa F''+(\xi F)'/2=0$。衰减的对称解满足 $F'/F=-\xi/(2\kappa)$。用总积分确定常数，便有

$$
u(x,t)=\frac{Q}{\sqrt{4\pi\kappa t}}e^{-x^2/(4\kappa t)},\qquad
\widehat\pi=\frac{Q^2}{4\kappa t\,u(0,t)^2}.
$$

若初始加热区已经是标准差 $\sigma_0$ 的高斯脉冲，扩散后方差为 $\sigma_0^2+2\kappa t$，从峰值反推将读得 $\pi[1+\sigma_0^2/(2\kappa t)]$。例如合成模型中 $\kappa=\sigma_0=1,t=10$，估值为 $1.05\pi\approx3.29867$。延迟测量能压低这一偏差，等太久又会遇到杆端和散热的影响；实际观测窗口需满足初始宽度远小于扩散长度，扩散长度又远小于到两端的距离。[多伦多大学 · 一维热方程](https://www.math.toronto.edu/ivrii/PDE-textbook/Chapter3/S3.1.html) · [MathWorld · 高斯函数及其积分](https://mathworld.wolfram.com/GaussianFunction.html)

## 气体分子速率的两个矩

处于热平衡的经典理想气体中，扣除整体漂移后，三个速度分量独立正态，方差同为 $\sigma^2=k_BT/m$。三维联合密度只依赖半径 $v$，乘上速度空间中球壳面积 $4\pi v^2$，得到麦克斯韦速率密度 $f(v)=\sqrt{2/\pi}\,v^2e^{-v^2/(2\sigma^2)}/\sigma^3$。代入 $y=v^2/(2\sigma^2)$ 计算一阶矩，而速率平方的均值直接把三个分量方差相加：

$$
E v=2\sigma\sqrt{2/\pi},\quad E v^2=3\sigma^2,\qquad
\pi=\frac{8E v^2}{3(Ev)^2}.
$$

因此只需采集速率，代入相应样本均值，速度的单位甚至会在比值中消掉。例如均方速率为 $3$、平均速率为 $1.60$ 时得 $3.125$。麦克斯韦分布有有限四阶矩，独立粒子的这两个样本矩以 $N^{-1/2}$ 的量级波动，其比值用一阶展开有同阶标准误；非平衡气体或分量间的相关性可能更改极限值。图中三分量是用极坐标法生成的独立标准正态伪随机样本。[OpenStax · 麦克斯韦速率分布和特征速率](https://openstax.org/books/university-physics-volume-2/pages/2-4-distribution-of-molecular-speeds)

## 带电圆盘的轴向电场

给一张半径为 $R$ 的薄圆盘均匀铺上面电荷密度 $\sigma$，在中心轴距离 $z>0$ 处测电场。令 $k$ 为用两点电荷间作用力独立标定的库仑常数。半径 $\rho$、宽 $d\rho$ 的环带电量 $2\pi\sigma\rho\,d\rho$。电场的横向分量因对称性抵消，沿轴向的贡献为 $kz(2\pi\sigma\rho\,d\rho)/(z^2+\rho^2)^{3/2}$。积分得到

$$
E_z=2\pi k\sigma\left(1-\frac{z}{\sqrt{z^2+R^2}}\right),\qquad
\frac{E_z}{2k\sigma}\longrightarrow\pi\quad(R/z\to\infty).
$$

$\sigma$ 可由等间距铺设的微小等量电荷和方格面积标定，避免用待测 $\pi$ 换算盘面积。若 $R/z=10$，把圆盘当作无限平面会低估 $1/\sqrt{101}\approx9.95\%$；比值每增十倍，边缘造成的相对偏差大致再缩十倍。图中使用理想均匀面电荷；真实孤立导体圆盘会使电荷向边缘集中，装置需能维持指定的分布。[OpenStax · 环与均匀圆盘的轴向电场](https://openstax.org/books/university-physics-volume-2/pages/5-5-calculating-electric-fields-of-charge-distributions)

## 用近日点速度丈量轨道

在牛顿引力的束缚双体轨道中，用两物体的相对坐标描述椭圆。设半长轴为 $a$，半短轴为 $b$，一圈周期为 $T$；近日点到焦点距离为 $r_p$，该处相对速率为 $v_p$。中心力矩为零，单位质量的角动量恒定，所以面积速度 $|\mathbf r\times\mathbf v|/2$ 恒定。近日点速度与半径垂直，面积速度恰为 $r_pv_p/2$。一圈扫过整个椭圆，而椭圆是将单位圆按两轴拉伸 $a,b$ 倍的图形，故

$$
\pi ab=\frac{T r_pv_p}{2},\qquad \widehat\pi=\frac{T r_pv_p}{2ab}.
$$

例如合成椭圆取 $a=1,b=0.8$，焦距为 $\sqrt{a^2-b^2}=0.6$，故 $r_p=0.4$。当 $v_p=2,T$ 读为 $6.28$，代入得 $3.14$。图中单独改变计时分辨率 $\Delta t$，若按最近刻度读数，则这一项的绝对误差至多为 $\Delta t\,r_pv_p/(4ab)$。真实观测还要由轨道倾角还原半轴和速率；其他天体摄动会使理想的闭合椭圆只在一定时间尺度内适用。[OpenStax · 开普勒第二定律与面积速度](https://openstax.org/books/university-physics-volume-1/pages/13-5-keplers-laws-of-planetary-motion)
