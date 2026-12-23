package net.bichum.lens;

/** Per-token x coordinates for horizontal, upright, NFC Korean OCR tokens. */
public final class LensInk {
    private LensInk() {}
    private static double advance(char c) {
        if (c >= 0xAC00 && c <= 0xD7A3 || c >= 0x3400 && c <= 0x9FFF) return 1;
        if (Character.isWhitespace(c)) return .31;
        if ("()[]{}.,:;!?'\"·".indexOf(c) >= 0) return .34;
        if ("mwMW".indexOf(c) >= 0) return .86;
        return c < 128 ? .57 : .64;
    }
    private static int luminance(int pixel) {
        return (54 * ((pixel >> 16) & 255) + 183 * ((pixel >> 8) & 255) + 19 * (pixel & 255)) >> 8;
    }
    public static int[] edges(String text, int[] pixels, int w, int h, int left) {
        if (text == null || pixels == null || text.length() < 2 || text.length() > 48 ||
            w > 1600 || h > 256 || h < 8 || w < 5*text.length() || left < 0 ||
            left > Integer.MAX_VALUE - w || pixels.length < w*h) return null;
        int n = text.length();
        double total = 0;
        for (int i=0; i<n; i++) {
            if (Character.isSurrogate(text.charAt(i))) return null;
            total += advance(text.charAt(i));
        }
        // Median border brightness works for both black print and reverse type.
        int[] border = new int[256];
        int count = 0;
        for (int x=0; x<w; x++) {
            border[luminance(pixels[x])]++;
            border[luminance(pixels[(h-1)*w+x])]++;
            count += 2;
        }
        for (int y=1; y<h-1; y++) {
            border[luminance(pixels[y*w])]++;
            border[luminance(pixels[y*w+w-1])]++;
            count += 2;
        }
        int bg = 0, acc = 0;
        while (bg<255 && (acc+=border[bg]) < count/2) bg++;
        double[] ink = new double[w];
        int contrast=0;
        for (int i=0; i<w*h; i++) {
            int d = Math.abs(luminance(pixels[i])-bg);
            if (d>30) {
                ink[i%w]+=Math.min(1,(d-30)/88.0)/h;
                contrast++;
            }
        }
        if (contrast < w*h/100 || contrast > w*h*.80) return null;
        double unit=w/total, pos=0;
        int[] out=new int[n+1];
        out[0]=left;
        out[n]=left+w;
        for (int i=1; i<n; i++) {
            double prev=advance(text.charAt(i-1)), next=advance(text.charAt(i));
            pos+=prev*unit;
            double span=Math.max(1,unit*Math.min(prev,next)*.29);
            int lo=Math.max(out[i-1]-left+1,(int)Math.ceil(pos-span));
            int hi=Math.min(w-(n-i),(int)Math.floor(pos+span));
            if (lo>hi) return null;
            double cost=Double.POSITIVE_INFINITY;
            for (int x=lo; x<=hi; x++) {
                double a=ink[x-1],b=ink[x];
                double v=Math.min(a,b)*3+.35*(a+b)+.29*Math.abs(x-pos)/span;
                if (v<cost) {
                    cost=v;
                    out[i]=left+x;
                }
            }
        }
        return out;
    }

    static int map(int px,int scaled,int offset,int original){
        if (original<=0 || scaled<=0 || offset<0 || offset>Integer.MAX_VALUE-original)
            throw new IllegalArgumentException("Invalid crop");
        return offset+(int)Math.round(Math.min(scaled,Math.max(0,px))*(double)original/scaled);
    }
}
