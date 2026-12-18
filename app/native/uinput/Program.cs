using System;
using System.Runtime.InteropServices;
using System.Threading;

class Program {
    [DllImport("libc.so.6", SetLastError = true)] static extern int open(string path, int flags);
    [DllImport("libc.so.6", SetLastError = true)] static extern int close(int fd);
    [DllImport("libc.so.6", SetLastError = true)] static extern IntPtr write(int fd, byte[] buf, UIntPtr count);
    [DllImport("libc.so.6", EntryPoint = "ioctl", SetLastError = true)] static extern int ioctlArg(int fd, uint req, IntPtr arg);
    [DllImport("libc.so.6", EntryPoint = "ioctl", SetLastError = true)] static extern int ioctlNone(int fd, uint req);

    const uint UI_SET_EVBIT = 0x40045564;
    const uint UI_SET_KEYBIT = 0x40045565;
    const uint UI_DEV_CREATE = 0x5501;
    const uint UI_DEV_DESTROY = 0x5502;
    const int EV_SYN = 0, EV_KEY = 1;

    static int[] KEYCODES = new int[] {
        115, 114, 113, 103, 108, 105, 106, 28, 352, 158, 102, 127, 174,
        164, 207, 119, 128, 168, 208, 402, 403, 358, 2 /*KEY_1*/, 3, 4, 5, 6, 7, 8, 9, 10, 11, 1, 0 /*unused*/
    };

    static void W(int fd, byte[] b) { write(fd, b, (UIntPtr)b.Length); }

    static void Emit(int fd, ushort type, ushort code, int val) {
        byte[] ev = new byte[16];
        BitConverter.GetBytes(0).CopyTo(ev, 0);          // tv_sec (32-bit)
        BitConverter.GetBytes(0).CopyTo(ev, 4);          // tv_usec
        BitConverter.GetBytes(type).CopyTo(ev, 8);
        BitConverter.GetBytes(code).CopyTo(ev, 10);
        BitConverter.GetBytes(val).CopyTo(ev, 12);
        W(fd, ev);
    }

    static int Main(string[] args) {
        if (args.Length < 1) { Console.Error.WriteLine("usage: uinject <keycode> [holdms]"); return 2; }
        int code = int.Parse(args[0]);
        int hold = args.Length > 1 ? int.Parse(args[1]) : 80;
        int fd = open("/dev/uinput", 1 | 0x800);
        if (fd < 0) { Console.Error.WriteLine("open /dev/uinput failed errno=" + Marshal.GetLastWin32Error()); return 1; }
        ioctlArg(fd, UI_SET_EVBIT, (IntPtr)EV_KEY);
        ioctlArg(fd, UI_SET_EVBIT, (IntPtr)EV_SYN);
        for (int k = 1; k < 256; k++) ioctlArg(fd, UI_SET_KEYBIT, (IntPtr)k);
        ioctlArg(fd, UI_SET_KEYBIT, (IntPtr)code);
        byte[] dev = new byte[1116];
        byte[] nm = System.Text.Encoding.ASCII.GetBytes("Remote-Input(Keyboard)");
        Array.Copy(nm, dev, nm.Length);
        BitConverter.GetBytes((ushort)0x03).CopyTo(dev, 80); // BUS_USB
        BitConverter.GetBytes((ushort)1).CopyTo(dev, 82);
        BitConverter.GetBytes((ushort)1).CopyTo(dev, 84);
        BitConverter.GetBytes((ushort)1).CopyTo(dev, 86);
        W(fd, dev);
        int r = ioctlNone(fd, UI_DEV_CREATE);
        if (r != 0) { Console.Error.WriteLine("UI_DEV_CREATE failed errno=" + Marshal.GetLastWin32Error()); return 1; }
        Thread.Sleep(400);
        Emit(fd, (ushort)EV_KEY, (ushort)code, 1); Emit(fd, (ushort)EV_SYN, 0, 0);
        Thread.Sleep(hold);
        Emit(fd, (ushort)EV_KEY, (ushort)code, 0); Emit(fd, (ushort)EV_SYN, 0, 0);
        Thread.Sleep(120);
        ioctlNone(fd, UI_DEV_DESTROY);
        close(fd);
        Console.WriteLine("sent key " + code);
        return 0;
    }
}
